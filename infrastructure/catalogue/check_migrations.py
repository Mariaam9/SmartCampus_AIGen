"""Read-only preflight for an existing SmartCampus database (no secrets printed)."""
from pathlib import Path
import hashlib
import subprocess
import os

infra = Path(__file__).resolve().parents[1]
os.chdir(infra)

def query(sql):
    return subprocess.check_output([
        'docker', 'compose', 'exec', '-T', 'postgres', 'sh', '-ec',
        'psql -X -A -t -F "$(printf "\\t")" -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$1"',
        'sh', sql], text=True).strip()

migrations = {p.parent.name: hashlib.sha256(p.read_bytes()).hexdigest()
              for p in (infra.parent / 'backend/prisma/migrations').glob('*/migration.sql')}
if query("SELECT to_regclass('public._prisma_migrations') IS NOT NULL") != 't':
    raise SystemExit('Pas de registre Prisma : utiliser init uniquement sur une base vide, sinon examiner la base.')
errors = []
seen = set()
rows = query('SELECT migration_name,checksum,(finished_at IS NOT NULL)::text FROM public._prisma_migrations WHERE rolled_back_at IS NULL ORDER BY started_at')
for row in rows.splitlines():
    name, checksum, finished = row.split('\t')
    print(name, 'appliquée' if finished == 'true' else 'inachevée')
    if finished != 'true':
        errors.append(f'Migration inachevée : {name}')
    if name not in migrations:
        errors.append(f'Migration absente du dépôt : {name}')
    elif migrations[name] != checksum:
        errors.append(f'Checksum différent : {name} (vérifier aussi les fins de ligne)')
    if name in seen:
        errors.append(f'Migration dupliquée : {name}')
    seen.add(name)
if query("SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='responsables' AND column_name='etablissementId' AND is_nullable='NO'") != '1':
    errors.append('Responsable.etablissementId obligatoire absent : restaurer les associations depuis une source fiable avant toute migration.')
else:
    if query("SELECT count(*) FROM pg_constraint WHERE conrelid='public.responsables'::regclass AND contype='f' AND conname='responsables_etablissementId_fkey' AND confrelid='public.etablissements'::regclass AND convalidated") != '1':
        errors.append('Clé étrangère Responsable → Etablissement absente ou non validée.')
    if query('SELECT count(*) FROM responsables r LEFT JOIN etablissements e ON e.id=r."etablissementId" WHERE e.id IS NULL') != '0':
        errors.append('Responsables sans établissement valide.')
if errors:
    raise SystemExit('\n'.join(errors) + '\nSTOP : aucune migration automatique, aucun reset, aucun resolve.')
print('Migrations en attente :', ', '.join(sorted(migrations.keys() - seen)) or 'aucune')
print('OK : historique connu et colonne Responsable.etablissementId présente. Ce contrôle ne couvre pas toute la dérive du schéma.')
