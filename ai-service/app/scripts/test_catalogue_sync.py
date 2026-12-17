"""Opt-in integration recipe. Creates only a temporary synthetic school/formation.
Requires the running document worker. Deletes only the records created by this run.
"""
import argparse
import time
import uuid
from app.database.connection import get_db_connection
from app.services.catalogue_indexer import MANAGED


def poll(conn, key, condition, timeout):
    deadline=time.monotonic()+timeout
    while time.monotonic()<deadline:
        rows=conn.execute('''SELECT d.id,d.statut::text,d."statutPublication"::text,v.version,v.hash,
              (SELECT COUNT(*) FROM document_chunks c WHERE c."documentVersionId"=v.id AND c.embedding IS NOT NULL),
              (SELECT string_agg(c.contenu,' ' ORDER BY c."chunkIndex") FROM document_chunks c WHERE c."documentVersionId"=v.id)
              FROM documents d LEFT JOIN LATERAL (SELECT id,version,hash FROM document_versions WHERE "documentId"=d.id ORDER BY version DESC LIMIT 1)v ON true
              WHERE d.type=%s AND d.description=%s''',(MANAGED,key)).fetchall()
        if len(rows)>1:raise AssertionError('Documents système en doublon')
        if rows and condition(rows[0]):return rows[0]
        time.sleep(3)
    raise AssertionError('Délai de synchronisation dépassé pour '+key)


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--run',action='store_true');p.add_argument('--timeout',type=int,default=300);a=p.parse_args()
    if not a.run:p.error('Utiliser --run pour autoriser la création de données fictives temporaires.')
    code='RECETTE_'+uuid.uuid4().hex[:10]; sid=None
    with get_db_connection() as conn:
        conn.rollback();conn.autocommit=True
        try:
            with conn.transaction():
                sid=conn.execute('''INSERT INTO etablissements (code,nom,"createdAt","updatedAt") VALUES (%s,%s,NOW(),NOW()) RETURNING id''',(code,'Établissement fictif '+code)).fetchone()[0]
                fid=conn.execute('''INSERT INTO formations ("etablissementId",nom,niveau,duree,statut,"createdAt","updatedAt") VALUES (%s,%s,'Licence','3 ans','PUBLIE',NOW(),NOW()) RETURNING id''',(sid,'Formation fictive '+code)).fetchone()[0]
            key=f'formation:{fid}'
            print('Établissement temporaire :',code,flush=True)
            first=poll(conn,key,lambda r:r[2]=='PUBLIE' and r[5]>0 and '3 ans' in (r[6] or ''),a.timeout)
            print('OK : ajout, chunks et embeddings',flush=True)
            conn.execute('''UPDATE formations SET duree='4 ans',"updatedAt"=NOW() WHERE id=%s AND "etablissementId"=%s''',(fid,sid))
            second=poll(conn,key,lambda r:r[2]=='PUBLIE' and r[3]>first[3] and r[4]!=first[4] and '4 ans' in (r[6] or '') and '3 ans' not in (r[6] or ''),a.timeout)
            assert first[0]==second[0]
            stale=conn.execute('''SELECT COUNT(*) FROM document_chunks c JOIN document_versions v ON v.id=c."documentVersionId" WHERE v."documentId"=%s AND v.version<%s''',(second[0],second[3])).fetchone()[0]
            assert stale==0, 'Vecteurs obsolètes conservés après réindexation'
            print('OK : modification, nouvelle version, anciens vecteurs retirés',flush=True)
            conn.execute('''UPDATE formations SET statut='ARCHIVE',"updatedAt"=NOW() WHERE id=%s AND "etablissementId"=%s''',(fid,sid))
            poll(conn,key,lambda r:r[1]=='SUPPRIME' and r[2]=='ARCHIVE' and r[5]==0,a.timeout)
            print('OK : retrait automatique de la formation archivée',flush=True)
        finally:
            if sid is not None:
                # Only the unique synthetic school of this run, never an existing school.
                conn.execute('DELETE FROM etablissements WHERE id=%s AND code=%s',(sid,code))
                print('Nettoyage de l’établissement fictif :',code,flush=True)
    print('RECETTE SYNCHRONISATION CATALOGUE : OK')

if __name__=='__main__':main()
