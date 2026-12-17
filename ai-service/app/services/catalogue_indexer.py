"""Versioned snapshots of public catalogue data in the existing document/pgvector tables.
Only the document worker owns this namespace; no uploads or candidate data are read.
"""
import hashlib
import json
import logging
import re
from dataclasses import dataclass
from functools import cached_property

from psycopg.rows import dict_row

from app.config.chunking_config import CHUNK_SIZE, CHUNK_OVERLAP, TABLE_CHUNK_SIZE
from app.config.embedding_config import EMBEDDING_MODEL, EMBEDDING_DIMENSION, EMBEDDING_MAX_LENGTH, EMBEDDING_NORMALIZE
from app.database.connection import get_db_connection
from app.database.vector_store import save_document_chunks
from app.services.document_chunking import chunk_document
from app.services.embedding_service import generate_embeddings

log = logging.getLogger(__name__)
MANAGED = 'SMARTCAMPUS_CATALOGUE_AUTO_V1'

@dataclass
class Snapshot:
    key: str
    school_id: int
    formation_id: int | None
    title: str
    sections: list[dict]

    @cached_property
    def digest(self):
        # Exclude volatile timestamps: rerunning a seed with identical values is a no-op.
        data = [self.key, self.school_id, self.formation_id, self.title, self.sections,
                EMBEDDING_MODEL, EMBEDDING_DIMENSION, EMBEDDING_MAX_LENGTH, EMBEDDING_NORMALIZE,
                CHUNK_SIZE, CHUNK_OVERLAP, TABLE_CHUNK_SIZE, 'catalogue-v1']
        return hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def section(title, text, kind, refs, **extra):
    return dict(title=title, content=text, tables=[], provenance=dict(
        catalogue_kind=kind, catalogue_refs=refs, **extra))


def fields(**values):
    return '\n'.join(f'{k} : {v}' for k,v in values.items() if v is not None and str(v).strip())


def build_snapshots(schools, forms, specs, programs, subjects, admissions, prereqs, tariffs):
    """Pure renderer; all source ids are retained; absent values stay absent."""
    out = []
    for school in schools:
        code = school['code']; sid = school['id']
        sf = [f for f in forms if f['school_id'] == sid]
        title = f"{code} — Catalogue des formations"
        ss = []
        if sf:
            listing = '\n'.join('- '+f['nom'] for f in sf)
            ss.append(section(title, f"Les formations enregistrées dans le catalogue {code} sont :\n{listing}",
                              'formations', {'etablissements':[sid], 'formations':[f['id'] for f in sf]}, school=code))
        # Only clauses literally shared by every published tariff for this school.
        st=[t for t in tariffs if t['formation_id'] in {f['id'] for f in sf}]
        if st and all(t.get('modalitesPaiement') for t in st):
            clauses=[re.split(r'(?<=\.)\s+',t['modalitesPaiement']) for t in st]
            common=[c for c in clauses[0] if c.startswith(('Frais d’inscription affichés :','Paiement intégral à l’inscription','Alternative :','Devise et articulation exacte')) and all(c in other for other in clauses[1:])]
            if common:
                ss.append(section(f'{code} — Modalités communes des tarifs publiés', '\n'.join(common), 'school_payment', {'etablissements':[sid],'tarifs':[t['id'] for t in st]},school=code))
        if school.get('description'):
            ss.append(section(f'{code} — Présentation', school['description'], 'school', {'etablissements':[sid]}, school=code))
        if ss:
            out.append(Snapshot(f'school:{sid}', sid, None, title, ss))
        for f in sf:
            fid = f['id']; name = f['nom']; title = f'{code} — {name} — Catalogue PostgreSQL'
            ss = []
            def add(label, text, kind, refs=None, **extra):
                if text and text.strip():
                    ss.append(section(f'{code} — {name} — {label}', text, kind,
                        {'etablissements':[sid], 'formations':[fid], **(refs or {})}, school=code, formation=name, **extra))
            add('Présentation et objectifs', fields(Formation=name, Niveau=f.get('niveau'), Description=f.get('description')), 'overview')
            if f.get('duree'):
                add('Durée et organisation', f"Durée et organisation : {f['duree']}", 'duration')
            for a in admissions:
                if a['formation_id']==fid:
                    add('Conditions d’accès', 'Conditions d’accès : '+a['description'], 'admission', {'conditions_admission':[a['id']]})
            for a in prereqs:
                if a['formation_id']==fid:
                    add('Prérequis', fields(Prérequis=a['description'], Niveau=a.get('niveau')), 'admission', {'prerequis':[a['id']]})
            for t in tariffs:
                if t['formation_id']!=fid: continue
                # A published amount is copied exactly. No currency, yearly conversion or inferred year.
                amount = format(t['montant'], 'f') if hasattr(t['montant'], 'as_tuple') else str(t['montant'])
                match=re.search(r'année (\d+)',t['libelle'],re.I)
                year=int(match.group(1)) if match else None
                payment=t.get('modalitesPaiement') or ''
                qualification='Devise à confirmer ; montant repris sans conversion.' if 'Devise et articulation exacte' in payment else None
                # Retain exact label/amount and original qualifications; avoid treating calculated scenarios as official annual tariffs.
                add('Tarif publié', fields(Tarif=t['libelle'], Montant=amount, Qualification=qualification,
                    Validité_début=t.get('valid_from'), Validité_fin=t.get('valid_to')), 'tariff', {'tarifs':[t['id']]},
                    tariff_label=t['libelle'], amount=amount, year=year)
                if payment:
                    add('Modalités de paiement', fields(Tarif=t['libelle'], Modalités=payment), 'payment', {'tarifs':[t['id']]},tariff_label=t['libelle'],year=year)
            for sp in specs:
                if sp['formation_id']!=fid: continue
                add('Spécialité', fields(Spécialité=sp['nom'], Description=sp.get('description')), 'specialty', {'specialites':[sp['id']]})
                for p in programs:
                    if p['specialite_id']!=sp['id']: continue
                    pid=p['id']; year=p.get('annee'); label=f"{sp['nom']} — {p['nom']}" + (f' — Année {year}' if year is not None else '')
                    refs={'specialites':[sp['id']], 'programmes':[pid]}
                    if p.get('description'):
                        add(label, fields(Programme=p['nom'], Année=year, Description=p['description']), 'programme', refs, year=year)
                    sm=[m for m in subjects if m['programme_id']==pid]
                    # Keep each subject with its semester, credits and associated official detail.
                    # A single section per subject prevents year/semester loss on chunk boundaries.
                    for m in sm:
                        text=fields(Matière=m['nom'], Code=m['code'], Année=year, Semestre=m.get('semestre'),
                                    Crédits=m.get('credits'), Coefficient=m.get('coefficient'), Heures=m.get('heures'),
                                    Compétences=m.get('competences'), Description=m.get('description'))
                        add(label+' — Matières principales', text, 'subjects', {**refs,'matieres':[m['id']]}, year=year)
                    # Separate compact list per programme for list queries; no invented subjects.
                    if sm:
                        add(label+' — Liste des matières', '\n'.join(['Matières principales :']+['- '+m['nom'] for m in sm]),
                            'subject_list', {**refs,'matieres':[m['id'] for m in sm]}, year=year)
            out.append(Snapshot(f'formation:{fid}', sid, fid, title, ss))
    return out


def load_snapshots(conn):
    # One repeatable read snapshot across all public catalogue tables. No private tables.
    with conn.transaction():
        conn.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
        with conn.cursor(row_factory=dict_row) as cur:
            def rows(sql): return cur.execute(sql).fetchall()
            schools=rows('SELECT id,code,nom,description FROM etablissements ORDER BY id')
            forms=rows('SELECT id,"etablissementId" AS school_id,nom,description,niveau,duree FROM formations WHERE statut=\'PUBLIE\' ORDER BY id')
            specs=rows('SELECT s.id,s."formationId" AS formation_id,s.nom,s.description FROM specialites s JOIN formations f ON f.id=s."formationId" WHERE f.statut=\'PUBLIE\' ORDER BY s.id')
            programs=rows('SELECT p.id,p."specialiteId" AS specialite_id,p.nom,p.description,p.annee FROM programmes p JOIN specialites s ON s.id=p."specialiteId" JOIN formations f ON f.id=s."formationId" WHERE f.statut=\'PUBLIE\' ORDER BY p.id')
            # to_jsonb keeps this compatible both before and after the optional academic-fields migration.
            subjects=rows('''SELECT pm."programmeId" AS programme_id,m.id,m.code,m.nom,m.description,m.credits,pm.semestre,pm.coefficient,
                to_jsonb(m)->>'heures' AS heures,to_jsonb(m)->>'competences' AS competences
                FROM programme_matieres pm JOIN matieres m ON m.id=pm."matiereId"
                JOIN programmes p ON p.id=pm."programmeId" JOIN specialites s ON s.id=p."specialiteId"
                JOIN formations f ON f.id=s."formationId" WHERE f.statut='PUBLIE'
                ORDER BY pm."programmeId",pm.semestre NULLS LAST,m.id''')
            valid=''' AND (x."dateDebutValidite" IS NULL OR x."dateDebutValidite"<=NOW()) AND (x."dateFinValidite" IS NULL OR x."dateFinValidite">=NOW())'''
            admissions=rows('''SELECT x.id,x."formationId" AS formation_id,x.description FROM conditions_admission x JOIN formations f ON f.id=x."formationId" WHERE f.statut='PUBLIE' AND x."statutPublication"='PUBLIE' '''+valid+' ORDER BY x.id')
            prereqs=rows('''SELECT x.id,x."formationId" AS formation_id,x.description,x.niveau FROM prerequis x JOIN formations f ON f.id=x."formationId" WHERE f.statut='PUBLIE' ORDER BY x.id''')
            tariffs=rows('''SELECT x.id,x."formationId" AS formation_id,x.libelle,x.montant,x."modalitesPaiement",x."dateDebutValidite"::text AS valid_from,x."dateFinValidite"::text AS valid_to FROM tarifs x JOIN formations f ON f.id=x."formationId" WHERE f.statut='PUBLIE' AND x."statutPublication"='PUBLIE' '''+valid+' ORDER BY x.id')
    return build_snapshots(schools,forms,specs,programs,subjects,admissions,prereqs,tariffs)


def make_chunks(snap, document_id, version_id):
    # Use the original chunker. Provenance is per section, including split parts.
    result=chunk_document(dict(document_id=document_id, version_id=version_id, filename=snap.key+'.md', status='SUCCESS', sections=snap.sections))
    counts={}
    for chunk in result['chunks']:
        idx=chunk['metadata']['section_index'];counts[idx]=counts.get(idx,0)+1
    for chunk in result['chunks']:
        md=chunk['metadata']; md.update(snap.sections[md['section_index']]['provenance'])
        md.update(source_kind='catalogue_postgresql', catalogue_key=snap.key, catalogue_hash=snap.digest, section_parts=counts[md['section_index']])
        # The existing RAG renderer strips "Section:" headings. Repeat identity in the evidence.
        chunk['content']=f"{snap.title}\n"+chunk['content']
    return result


def existing(conn):
    with conn.cursor(row_factory=dict_row) as cur:
        rows=cur.execute('''SELECT d.id,d.description AS key,d.statut::text AS status,d."statutPublication"::text AS publication,
              v.id AS version_id,v.version,v.hash,
              (SELECT COUNT(*) FROM document_chunks c WHERE c."documentVersionId"=v.id AND c.embedding IS NOT NULL) AS vectors,
              (SELECT COUNT(*) FROM document_chunks c WHERE c."documentVersionId"=v.id) AS chunks,
              (SELECT t.statut::text FROM traitements_documents t WHERE t."documentVersionId"=v.id ORDER BY t."createdAt" DESC,t.id DESC LIMIT 1) AS processing
              FROM documents d LEFT JOIN LATERAL (SELECT id,version,hash FROM document_versions WHERE "documentId"=d.id ORDER BY version DESC LIMIT 1) v ON true
              WHERE d.type=%s AND d."uploadedBy" IS NULL ORDER BY d.id''',(MANAGED,)).fetchall()
    result={}
    for row in rows:
        if row['key'] in result: raise RuntimeError('Doublon de document catalogue système : '+str(row['key']))
        result[row['key']]=row
    return result


def unchanged(row,snap):
    return bool(row and row['hash']==snap.digest and row['status']=='ACTIF' and row['publication']=='PUBLIE'
                and row['processing']=='TERMINE' and row['vectors']>0 and row['vectors']==row['chunks'])


def retire(conn,row,deleted=False):
    with conn.transaction():
        conn.execute('UPDATE documents SET statut=%s::"DocumentStatus", "statutPublication"=\'ARCHIVE\', "updatedAt"=NOW() WHERE id=%s AND type=%s',('SUPPRIME' if deleted else 'ACTIF',row['id'],MANAGED))
        if deleted:
            conn.execute('DELETE FROM document_chunks WHERE "documentVersionId" IN (SELECT id FROM document_versions WHERE "documentId"=%s)',(row['id'],))
            if row['version_id'] and row['status']!='SUPPRIME':
                conn.execute('''INSERT INTO traitements_documents ("documentVersionId","typeOperation",statut,"dateDebut","dateFin","createdAt") VALUES (%s,'SUPPRESSION','TERMINE',NOW(),NOW(),NOW())''',(row['version_id'],))


def prepare_version(conn,snap,row):
    # Persist a job before inference. A failed/restarted job reuses its version if the hash matches.
    with conn.transaction():
        if row:
            did=row['id']; version=row['version'] or 0
            conn.execute('''UPDATE documents SET "etablissementId"=%s,"formationId"=%s,nom=%s,statut='ACTIF',"statutPublication"='BROUILLON',"updatedAt"=NOW() WHERE id=%s AND type=%s''',(snap.school_id,snap.formation_id,snap.title,did,MANAGED))
        else:
            did=conn.execute('''INSERT INTO documents ("etablissementId","formationId",nom,type,description,statut,"statutPublication","createdAt","updatedAt") VALUES (%s,%s,%s,%s,%s,'ACTIF','BROUILLON',NOW(),NOW()) RETURNING id''',(snap.school_id,snap.formation_id,snap.title,MANAGED,snap.key)).fetchone()[0]; version=0
        if row and row['hash']==snap.digest and row['version_id']:
            vid=row['version_id']
        else:
            version+=1
            vid=conn.execute('''INSERT INTO document_versions ("documentId",version,"nomFichier","cheminFichier",hash,"createdAt") VALUES (%s,%s,%s,%s,%s,NOW()) RETURNING id''',(did,version,snap.key+'.md','catalogue://'+snap.key,snap.digest)).fetchone()[0]
        conn.execute('''UPDATE traitements_documents SET statut='ECHEC',"dateFin"=NOW(),erreur='Synchronisation interrompue; reprise automatique' WHERE "documentVersionId" IN (SELECT id FROM document_versions WHERE "documentId"=%s) AND statut='EN_COURS' ''',(did,))
        jid=conn.execute('''INSERT INTO traitements_documents ("documentVersionId","typeOperation",statut,"dateDebut","createdAt") VALUES (%s,%s::"DocumentOperationType",'EN_COURS',NOW(),NOW()) RETURNING id''',(vid,'AJOUT' if version==1 else 'MODIFICATION')).fetchone()[0]
    return did,vid,version,jid


def publish(conn,snap,row):
    did,vid,version,jid=prepare_version(conn,snap,row)
    try:
        chunk_result=make_chunks(snap,did,vid)
        chunks=chunk_result['chunks']
        if not chunks: raise ValueError('Aucun passage du catalogue : '+snap.key)
        embeddings=generate_embeddings([c['content'] for c in chunks])
        current={s.key:s for s in load_snapshots(conn)}.get(snap.key)
        if current is None or current.digest!=snap.digest:
            raise ValueError('Catalogue modifié pendant le calcul; nouvelle tentative prévue')
        with conn.transaction():
            saved=save_document_chunks(chunk_result,embeddings,connection=conn)
            if saved['saved_chunks']!=len(chunks): raise RuntimeError('Stockage catalogue incomplet')
            conn.execute('''UPDATE traitements_documents SET statut='TERMINE',"dateFin"=NOW(),erreur=NULL WHERE id=%s''',(jid,))
            conn.execute('''DELETE FROM document_chunks WHERE "documentVersionId" IN (SELECT id FROM document_versions WHERE "documentId"=%s AND id<>%s)''',(did,vid))
            conn.execute('UPDATE documents SET "statutPublication"=\'PUBLIE\',"updatedAt"=NOW() WHERE id=%s AND type=%s',(did,MANAGED))
        log.info('Catalogue indexed: %s, version %s, %s chunks',snap.key,version,len(chunks))
        return True
    except Exception as exc:
        conn.execute('''UPDATE traitements_documents SET statut='ECHEC',"dateFin"=NOW(),erreur=%s WHERE id=%s AND statut='EN_COURS' ''',(str(exc)[:5000],jid))
        raise


def synchronize(stop, should_yield=lambda:False):
    """Called only by the existing lock-owning document worker. Retry on later scans."""
    with get_db_connection() as conn:
        conn.rollback(); conn.autocommit=True
        snapshots=load_snapshots(conn); old=existing(conn); desired={s.key:s for s in snapshots}
        for key,row in old.items():
            if key not in desired and row['status']!='SUPPRIME': retire(conn,row,True)
            elif key in desired and not unchanged(row,desired[key]) and row['publication']=='PUBLIE': retire(conn,row)
        for snap in snapshots:
            if stop.is_set() or should_yield(): return False
            row=old.get(snap.key)
            if unchanged(row,snap): continue
            try:
                publish(conn,snap,row)
            except Exception:
                log.exception('Catalogue indexing failed: %s; next scan will retry',snap.key)
        return True
