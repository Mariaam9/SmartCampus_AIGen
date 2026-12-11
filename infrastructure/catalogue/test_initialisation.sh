#!/usr/bin/env bash
# Test isolé : ne crée ni ne modifie les comptes de la base principale.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose config --quiet
docker compose up -d --wait postgres
docker compose build backend
testdb="sc_init_test_$(date +%s)_$$"
docker compose exec -T postgres sh -ec 'createdb -U "$POSTGRES_USER" "$1"' sh "$testdb"
cleanup() { docker compose exec -T postgres sh -ec 'dropdb -U "$POSTGRES_USER" --if-exists "$1"' sh "$testdb"; }
trap cleanup EXIT
# Ne pas activer vector manuellement : la nouvelle migration doit le faire.
docker compose run --rm --no-deps -T -e SC_TEST_DB="$testdb" backend node --input-type=module - <<'JS'
import {randomBytes} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import pg from 'pg';
import bcrypt from 'bcryptjs';
assert.match(process.env.SC_TEST_DB ?? '', /^sc_init_test_[0-9]+_[0-9]+$/);
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/' + process.env.SC_TEST_DB;
process.env.DATABASE_URL = url.href;
const env = process.env;
Object.assign(env, {ADMIN_EMAIL:'admin@smartcampus.tn',ADMIN_NOM:'Admin',ADMIN_PRENOM:'SmartCampus'});
const expected = [
  {email:env.ADMIN_EMAIL,role:'ADMIN',code:null,key:'ADMIN_PASSWORD'},
  ...['IIT','ISA','ISB'].map(code=>({email:`responsable.nau.${code.toLowerCase()}@gmail.com`,role:'RESPONSABLE',code,key:`RESPONSABLE_${code}_PASSWORD`}))
];
for (const item of expected) env[item.key] = randomBytes(24).toString('hex');
const run = (cmd,args) => execFileSync(cmd,args,{stdio:'inherit',env});
const db = new pg.Client({connectionString:url.href});
await db.connect();
try {
  const before = await db.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='public'");
  assert.equal(before.rows[0].n,0);
  run('./node_modules/.bin/prisma',['migrate','deploy']);
  run('./node_modules/.bin/prisma',['migrate','status']);
  const vector = await db.query("SELECT extversion FROM pg_extension WHERE extname='vector'");
  assert.equal(vector.rowCount,1);
  const seed=()=>run('./node_modules/.bin/tsx',['prisma/seed.ts']);
  seed();
  const read=async()=> (await db.query('SELECT u.id,u.email,u.role,u."passwordHash",e.code FROM users u LEFT JOIN responsables r ON r."userId"=u.id LEFT JOIN etablissements e ON e.id=r."etablissementId" ORDER BY u.email')).rows;
  const first=await read();
  assert.equal(first.length,4);
  for (const item of expected) {
    const row=first.find(u=>u.email===item.email);
    assert.ok(row,`Compte absent : ${item.email}`);
    assert.ok(row.role===item.role && row.code===item.code,`Rôle ou établissement incorrect : ${item.email}`);
    assert.ok(await bcrypt.compare(env[item.key],row.passwordHash),`Mot de passe initial invalide : ${item.email}`);
  }
  // Changer les secrets proposés au seed ne doit pas changer les comptes existants.
  for (const item of expected) env[item.key] = randomBytes(24).toString('hex');
  seed();
  const second=await read();
  assert.ok(JSON.stringify(first)===JSON.stringify(second),'Un compte existant a changé');
  const counts=await db.query('SELECT (SELECT count(*)::int FROM etablissements) AS etablissements,(SELECT count(*)::int FROM formations) AS formations,(SELECT count(*)::int FROM specialites) AS specialites,(SELECT count(*)::int FROM programmes) AS programmes,(SELECT count(*)::int FROM matieres) AS matieres,(SELECT count(*)::int FROM programme_matieres) AS associations,(SELECT count(*)::int FROM tarifs WHERE "statutPublication"=\'PUBLIE\') AS tarifs');
  assert.deepEqual(Object.values(counts.rows[0]),[3,32,22,46,796,796,28]);
  console.log('OK : migrations, pgvector automatique, catalogue, 4 comptes, mots de passe distincts et comptes conservés au second seed.');
} finally { await db.end(); }
JS
