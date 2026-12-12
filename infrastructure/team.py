"""SmartCampus local team environment. Windows and Linux; no Bash on host."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
import urllib.error

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PROJECT = 'smartcampus-team'
SERVICES = ('backend', 'frontend', 'ai-service')
PRISMA = './node_modules/.bin/prisma'
ENV = os.environ.copy()
# Configuration from this checkout, not a different shell/project.
for key in ('COMPOSE_FILE', 'COMPOSE_PROJECT_NAME', 'COMPOSE_PROFILES',
            'COMPOSE_ENV_FILES', 'POSTGRES_DB', 'POSTGRES_USER',
            'POSTGRES_PASSWORD', 'POSTGRES_PORT', 'SMARTCAMPUS_DATABASE_URL'):
    ENV.pop(key, None)
ENV['COMPOSE_PROFILES'] = ''
BASE = ['docker', 'compose', '-p', PROJECT, '--env-file', str(HERE / '.env'),
        '-f', str(HERE / 'docker-compose.yaml'), '-f', str(HERE / 'team.compose.yaml')]


def run(args, **kwargs):
    return subprocess.run(args, cwd=HERE, env=ENV, check=True, **kwargs)


def dc(*args, **kwargs):
    return run(BASE + list(args), **kwargs)


def output(*args):
    return dc(*args, stdout=subprocess.PIPE, text=True).stdout.strip()


def fail(message):
    raise SystemExit('STOP : ' + message)


def config():
    if not (HERE / '.env').is_file() or not (ROOT / 'backend/.env').is_file():
        fail('Configuration absente. Exécuter team.py sync dans un nouveau clone.')
    # Do not echo resolved configuration: it contains secrets.
    c = json.loads(output('config', '--format', 'json'))
    p = c['services']['postgres']['environment']
    if p.get('POSTGRES_DB') != 'smartcampus' or p.get('POSTGRES_USER') != 'smartcampus':
        fail('Utiliser un nouveau clone sans copier les anciens .env.')
    for service in ('backend', 'ai-service'):
        u = urlsplit(c['services'][service]['environment']['DATABASE_URL'])
        if (u.scheme not in ('postgres', 'postgresql') or u.hostname != 'postgres'
                or u.port not in (None, 5432) or unquote(u.path) != '/smartcampus'
                or unquote(u.username or '') != p['POSTGRES_USER']
                or unquote(u.password or '') != p['POSTGRES_PASSWORD']):
            fail('DATABASE_URL et POSTGRES_DB/USER/PASSWORD incohérents.')
    if c['services']['backend']['environment'].get('NODE_ENV') != 'development':
        fail('Ce script est réservé au développement local.')
    for service in ('postgres', *SERVICES):
        if c['services'][service]['container_name'] != PROJECT + '-' + service:
            fail('Nom de conteneur inattendu.')
    for volume in ('postgres_data', 'documents_data', 'embeddings_cache'):
        if c['volumes'][volume]['name'] != PROJECT + '_' + volume:
            fail('Volume inattendu : ' + volume)
    if c['name'] != PROJECT:
        fail('Projet Compose inattendu.')


def pg(sql):
    return output('exec', '-T', 'postgres', 'sh', '-ec',
                  'psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"',
                  'sh', sql)


def backend(*args):
    dc('run', '--rm', '--no-deps', '-T', 'backend', *args)


def history():
    tables = int(pg("SELECT count(*) FROM pg_tables WHERE schemaname='public'"))
    if tables == 0:
        return False
    if pg("SELECT to_regclass('public._prisma_migrations') IS NOT NULL") != 't':
        fail('Base non vide sans historique Prisma. Aucun reset automatique.')
    migrations = {p.parent.name: hashlib.sha256(p.read_bytes()).hexdigest()
                  for p in (ROOT / 'backend/prisma/migrations').glob('*/migration.sql')}
    rows = pg("SELECT migration_name || '|' || checksum || '|' || (finished_at IS NOT NULL)::text FROM public._prisma_migrations WHERE rolled_back_at IS NULL ORDER BY started_at")
    seen = set()
    for row in rows.splitlines():
        name, checksum, finished = row.split('|')
        if name not in migrations or migrations[name] != checksum or finished != 'true' or name in seen:
            fail('Historique incompatible : ' + name + '. Aucun reset ni resolve.')
        seen.add(name)
    print('Migrations en attente :', ', '.join(sorted(migrations.keys() - seen)) or 'aucune', flush=True)
    # Reuse the project's original check for the current known schema.
    if pg("SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='responsables' AND column_name='etablissementId' AND is_nullable='NO'") != '1':
        fail('Relation Responsable–Etablissement absente.')
    if pg("SELECT count(*) FROM pg_constraint WHERE conrelid='public.responsables'::regclass AND contype='f' AND conname='responsables_etablissementId_fkey' AND confrelid='public.etablissements'::regclass AND convalidated") != '1':
        fail('Clé étrangère Responsable–Etablissement absente.')
    return True


def backup():
    folder = Path.home() / 'SmartCampus_Backups' / PROJECT
    folder.mkdir(parents=True, exist_ok=True)
    fd, path = tempfile.mkstemp(prefix='avant_sync_', suffix='.dump', dir=folder)
    with os.fdopen(fd, 'wb') as f:
        dc('exec', '-T', 'postgres', 'sh', '-ec',
           'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"', stdout=f)
    if Path(path).stat().st_size == 0:
        fail('Sauvegarde vide.')
    with open(path, 'rb') as f:
        dc('exec', '-T', 'postgres', 'pg_restore', '-l', stdin=f, stdout=subprocess.DEVNULL)
    print('Sauvegarde lisible :', path, flush=True)


def demo(mode):
    dc('run', '--rm', '--no-deps', '-T', '-e', 'SC_TEAM_DEMO=1', 'backend',
       'node', 'prisma/demo_accounts.mjs', mode)


def check():
    if not history():
        fail('Base vide. Exécuter sync.')
    backend(PRISMA, 'migrate', 'status')
    if not pg("SELECT extversion FROM pg_extension WHERE extname='vector'"):
        fail('pgvector absent.')
    demo('--check')
    print('Catalogue (établissements, formations, spécialités, programmes, matières, associations, tarifs publiés) :')
    print(pg("SELECT concat_ws(',',(SELECT count(*) FROM etablissements),(SELECT count(*) FROM formations),(SELECT count(*) FROM specialites),(SELECT count(*) FROM programmes),(SELECT count(*) FROM matieres),(SELECT count(*) FROM programme_matieres),(SELECT count(*) FROM tarifs WHERE \"statutPublication\"='PUBLIE'))"))
    dc('ps')


def sync():
    # New clone only: no old .env copies or old volumes needed.
    run([sys.executable, str(HERE / 'catalogue/init_env.py')])
    config()
    dc('up', '-d', '--wait', 'postgres')
    dc('build', *SERVICES)
    # Do not modify a running application's schema or seed under concurrent writes.
    dc('stop', *SERVICES)
    existing = history()
    if existing:
        backup()
    backend(PRISMA, 'migrate', 'deploy')
    backend(PRISMA, 'migrate', 'status')
    backend('./node_modules/.bin/tsx', 'prisma/seed.ts', '--catalogue-only')
    demo('--apply')
    dc('up', '-d', 'postgres', *SERVICES)
    check()
    print('OK : http://localhost:5173. Tester les connexions et Ollama.', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['sync', 'start', 'stop', 'check', 'logs'])
    args = parser.parse_args()
    if args.action == 'sync':
        sync()
        return
    config()
    if args.action == 'start':
        dc('up', '-d', '--wait', 'postgres')
        if not history():
            fail('Base vide. Exécuter sync.')
        backend(PRISMA, 'migrate', 'status')
        dc('up', '-d', 'postgres', *SERVICES)
        dc('ps')
    elif args.action == 'stop':
        dc('stop', 'postgres', *SERVICES)
    elif args.action == 'check':
        check()
    else:
        dc('logs', '--tail', '80', *SERVICES)


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as error:
        # A resolved Compose configuration can include secrets; do not dump stdout.
        fail(f'Commande interrompue (code {error.returncode}). Lire les erreurs précédentes. Aucun reset automatique.')
