"""Read-only status/wait for the existing worker's catalogue index. No second worker."""
import argparse
import json
import time
from app.database.connection import get_db_connection
from app.services.catalogue_indexer import load_snapshots, existing, unchanged, MANAGED


def status():
    with get_db_connection() as conn:
        conn.rollback();conn.autocommit=True
        snapshots=load_snapshots(conn); rows=existing(conn)
        wanted={s.key for s in snapshots}
        pending=[s.key for s in snapshots if not unchanged(rows.get(s.key),s)]
        obsolete=[key for key,row in rows.items() if key not in wanted and row['status']!='SUPPRIME']
        valid=[rows[s.key] for s in snapshots if unchanged(rows.get(s.key),s)]
        invalid=conn.execute('''SELECT COUNT(*) FROM document_chunks c JOIN document_versions v ON v.id=c."documentVersionId" JOIN documents d ON d.id=v."documentId" WHERE d.type=%s AND (c.embedding IS NULL OR vector_dims(c.embedding)<>384)''',(MANAGED,)).fetchone()[0]
        by_school={}
        for snap in snapshots:
            if unchanged(rows.get(snap.key),snap):
                school=snap.sections[0]['provenance']['school']; rec=by_school.setdefault(school,{'documents':0,'chunks':0});rec['documents']+=1;rec['chunks']+=rows[snap.key]['chunks']
        fingerprints={s.key:[rows[s.key]['id'],rows[s.key]['version_id'],rows[s.key]['hash'],rows[s.key]['chunks']] for s in snapshots if unchanged(rows.get(s.key),s)}
        return dict(expected=len(snapshots),indexed=len(valid),pending=pending,obsolete=obsolete,invalid_vectors=invalid,by_school=by_school, fingerprints=fingerprints)


def ready(data):
    return data['expected']>0 and not (data['pending'] or data['obsolete'] or data['invalid_vectors'])


def wait(timeout):
    until=time.monotonic()+timeout
    while True:
        data=status();print(json.dumps({k:v for k,v in data.items() if k!='fingerprints'},ensure_ascii=False),flush=True)
        if ready(data):return data
        if time.monotonic()>=until:raise SystemExit('STOP : index incomplet. Consulter les logs du service IA.')
        time.sleep(5)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--wait',action='store_true');parser.add_argument('--timeout',type=int,default=900)
    parser.add_argument('--verify-idempotence',action='store_true',help='Comparer deux états stables (catalogue inchangé).')
    parser.add_argument('--interval',type=int,default=75)
    args=parser.parse_args()
    data=wait(args.timeout if args.wait else 0)
    if args.verify_idempotence:
        time.sleep(args.interval)
        other=wait(args.timeout)
        if data['fingerprints']!=other['fingerprints']:raise SystemExit('STOP : empreintes/versions différentes; vérifier les changements concurrents.')
        print('IDEMPOTENCE : OK (deux états stables identiques)')
    print('INDEX CATALOGUE : OK')

if __name__=='__main__':main()
