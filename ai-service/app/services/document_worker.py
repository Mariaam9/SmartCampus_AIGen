"""Persistent document jobs on the existing traitements_documents table.
Single active worker per database (PostgreSQL session advisory lock).
The backend creates jobs transactionally with each document change.
"""
import logging
import os
import time
from pathlib import Path
from threading import Event, Thread

import psycopg
from psycopg.rows import dict_row
from pgvector.psycopg import register_vector

from app.database.connection import get_database_url
from app.database.vector_store import save_document_chunks
from app.services.document_extraction import extract_document
from app.services.document_chunking import chunk_document
from app.services.embedding_service import generate_embeddings

log = logging.getLogger(__name__)
LOCK_ID = 713090047
ACTIVE = 'SMARTCAMPUS_WORKER_ACTIVE'
ROOT = Path(os.getenv('DOCUMENTS_ROOT', '/app/uploads/documents')).resolve()


def connect():
    conn = psycopg.connect(get_database_url(), autocommit=True)
    try:
        register_vector(conn)
    except Exception:
        conn.close()
        raise
    conn.row_factory = dict_row
    return conn


def claim(conn):
    with conn.transaction():
        row = conn.execute('''
            SELECT t.id, t."documentVersionId" AS version_id,
                   t."typeOperation"::text AS operation,
                   v."documentId" AS document_id, v."nomFichier" AS filename,
                   v."cheminFichier" AS path
            FROM traitements_documents t JOIN document_versions v ON v.id=t."documentVersionId"
            WHERE t.statut='EN_ATTENTE' ORDER BY t.id
            LIMIT 1 FOR UPDATE OF t SKIP LOCKED
        ''').fetchone()
        if row:
            conn.execute('''UPDATE traitements_documents SET statut='EN_COURS',
                "dateDebut"=NOW(), "dateFin"=NULL, erreur=%s WHERE id=%s''', (ACTIVE, row['id']))
        return row


def finish(conn, job, error=None):
    conn.execute('''UPDATE traitements_documents SET statut=%s::"ProcessingStatus",
        "dateFin"=NOW(), erreur=%s WHERE id=%s AND statut='EN_COURS' AND erreur=%s''',
        ('ECHEC' if error else 'TERMINE', str(error)[:5000] if error else None, job['id'], ACTIVE))


def current(conn, job):
    return conn.execute('''SELECT d.statut::text AS status,
        (SELECT id FROM document_versions WHERE "documentId"=d.id ORDER BY version DESC LIMIT 1) AS latest,
        (SELECT id FROM traitements_documents WHERE "documentVersionId"=%s ORDER BY "createdAt" DESC,id DESC LIMIT 1) AS latest_job
        FROM documents d WHERE d.id=%s''', (job['version_id'], job['document_id'])).fetchone()


def process(conn, job):
    state = current(conn, job)
    if not state:
        raise ValueError('Document introuvable.')
    if job['operation'] == 'SUPPRESSION':
        with conn.transaction():
            conn.execute('SELECT id FROM documents WHERE id=%s FOR UPDATE', (job['document_id'],))
            state = current(conn, job)
            if not state or state['status'] != 'SUPPRIME':
                raise ValueError('Suppression non confirmée.')
            conn.execute('''DELETE FROM document_chunks WHERE "documentVersionId" IN
                (SELECT id FROM document_versions WHERE "documentId"=%s)''', (job['document_id'],))
            finish(conn, job)
        return
    if state['status'] != 'ACTIF' or state['latest'] != job['version_id'] or state['latest_job'] != job['id']:
        raise ValueError('Traitement remplacé par une modification ou suppression plus récente.')
    path = (ROOT / Path(job['path']).name).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError('Fichier documentaire introuvable.')
    if path.stat().st_size > 20 * 1024 * 1024:
        raise ValueError('Fichier trop volumineux.')
    try:
        extracted = extract_document(path.read_bytes(), job['filename'], job['document_id'], job['version_id'])
    except ValueError as exc:
        if 'no extractable text' in str(exc).lower():
            raise ValueError('Aucun texte exploitable. Pour un PDF scanné, fournir une version avec texte sélectionnable (OCR préalable).') from exc
        raise
    if extracted.get('status') not in ('SUCCESS', 'WARNING'):
        raise ValueError('Extraction impossible.')
    chunks = chunk_document(extracted)
    if not chunks.get('chunks'):
        raise ValueError('Aucun texte exploitable. Pour un PDF scanné, fournir une version avec texte sélectionnable (OCR préalable).')
    embeddings = generate_embeddings([c['content'] for c in chunks['chunks']])
    # Do not hold a database lock during expensive embedding inference.
    # Serialize the final write against NestJS edits/deletion, then commit
    # vectors, old-version cleanup and the processing status together.
    with conn.transaction():
        conn.execute('SELECT id FROM documents WHERE id=%s FOR UPDATE', (job['document_id'],))
        state = current(conn, job)
        if not state or state['status'] != 'ACTIF' or state['latest'] != job['version_id'] or state['latest_job'] != job['id']:
            finish(conn, job, 'Traitement remplacé par un changement plus récent.')
            return
        saved = save_document_chunks(chunks, embeddings, connection=conn)
        if saved.get('status') != 'SUCCESS' or saved.get('saved_chunks') != len(chunks['chunks']):
            raise ValueError('Stockage vectoriel incomplet.')
        conn.execute('''DELETE FROM document_chunks WHERE "documentVersionId" IN
            (SELECT id FROM document_versions WHERE "documentId"=%s AND id<>%s)''',
            (job['document_id'], job['version_id']))
        finish(conn, job)


def run(stop):
    while not stop.is_set():
        try:
            with connect() as conn:
                if not conn.execute('SELECT pg_try_advisory_lock(%s) AS acquired', (LOCK_ID,)).fetchone()['acquired']:
                    stop.wait(3)
                    continue
                # Only recover jobs claimed by this worker, not direct legacy API operations.
                conn.execute('''UPDATE traitements_documents SET statut='EN_ATTENTE',
                    "dateDebut"=NULL, "dateFin"=NULL, erreur=NULL
                    WHERE statut='EN_COURS' AND erreur=%s''', (ACTIVE,))
                next_catalogue = 0.0
                while not stop.is_set():
                    row = claim(conn)
                    if not row:
                        if os.getenv('SC_CATALOGUE_INDEX', '1') == '1' and time.monotonic() >= next_catalogue:
                            from app.services.catalogue_indexer import synchronize
                            interval = max(10, int(os.getenv('SC_CATALOGUE_INDEX_INTERVAL', '60')))
                            try:
                                done = synchronize(stop, lambda: bool(conn.execute("SELECT 1 FROM traitements_documents WHERE statut='EN_ATTENTE' LIMIT 1").fetchone()))
                                next_catalogue = time.monotonic() + (interval if done else 2)
                            except Exception:
                                log.exception('Catalogue synchronization failed; retrying')
                                next_catalogue = time.monotonic() + interval
                        stop.wait(2)
                        continue
                    try:
                        process(conn, row)
                    except Exception as exc:
                        log.exception('Document job %s failed', row['id'])
                        finish(conn, row, exc)
        except Exception:
            log.exception('Document worker unavailable; retrying connection')
            stop.wait(5)


def start_worker():
    stop = Event()
    thread = Thread(target=run, args=(stop,), name='smartcampus-document-worker', daemon=True)
    thread.start()
    return stop, thread
