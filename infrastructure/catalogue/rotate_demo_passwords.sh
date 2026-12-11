#!/usr/bin/env bash
# Explicit, targeted rotation for existing development accounts only.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "${1:-}" == --apply ]] || { echo 'Usage: bash catalogue/rotate_demo_passwords.sh --apply (modifie les trois comptes de démonstration existants)' >&2; exit 2; }
umask 077
python3 catalogue/check_migrations.py
python3 catalogue/prepare_responsable_env.py
main_db=$(docker compose exec -T postgres sh -ec 'psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT current_database()"')
backup_dir="$HOME/.local/state/smartcampus/backups"
mkdir -p "$backup_dir"
backup=$(mktemp "$backup_dir/avant_rotation_XXXXXX.dump")
docker compose exec -T postgres sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup"
test -s "$backup"
docker compose exec -T postgres pg_restore -l < "$backup" >/dev/null
printf 'Sauvegarde privée : %s\n' "$backup"
docker compose run --rm --no-deps -T -e SC_EXPECTED_DB="$main_db" backend node --input-type=module - <<'JS'
import pg from 'pg';
import bcrypt from 'bcryptjs';
const url = new URL(process.env.DATABASE_URL);
if(url.hostname !== 'postgres' || !['','5432'].includes(url.port) || decodeURIComponent(url.pathname.slice(1)) !== process.env.SC_EXPECTED_DB) throw Error('Base inattendue. Arrêt.');
const accounts = ['IIT','ISA','ISB'].map(code=>({code,email:`responsable.nau.${code.toLowerCase()}@gmail.com`, password:process.env[`RESPONSABLE_${code}_PASSWORD`]}));
if(accounts.some(a=>!a.password || a.password.length<12 || Buffer.byteLength(a.password)>72) || new Set([...accounts.map(a=>a.password),process.env.ADMIN_PASSWORD]).size!==4) throw Error('Secrets invalides.');
const db=new pg.Client({connectionString:url.href});
await db.connect();
try {
  await db.query('BEGIN');
  for(const a of accounts) {
    const r=await db.query('SELECT u.id,u.role,u."passwordHash",e.code FROM users u JOIN responsables r ON r."userId"=u.id JOIN etablissements e ON e.id=r."etablissementId" WHERE u.email=$1 FOR UPDATE OF u,r',[a.email]);
    if(r.rowCount!==1 || r.rows[0].role!=='RESPONSABLE' || r.rows[0].code!==a.code) throw Error(`Compte incompatible ou absent : ${a.email}`);
    if(!await bcrypt.compare(a.password,r.rows[0].passwordHash)) {
      await db.query('UPDATE users SET "passwordHash"=$1,"updatedAt"=NOW() WHERE id=$2',[await bcrypt.hash(a.password,12),r.rows[0].id]);
    }
  }
  await db.query('COMMIT');
  console.log('OK : 3 comptes Responsables vérifiés ; mots de passe locaux appliqués, aucun autre compte modifié.');
} catch(error) { await db.query('ROLLBACK'); throw error; } finally { await db.end(); }
JS
