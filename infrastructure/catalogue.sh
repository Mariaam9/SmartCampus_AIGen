#!/usr/bin/env bash
# Données académiques uniquement. Ne pas exécuter le seed global sur une base existante.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
mode=${1:-verify}
pg() { docker compose exec -T postgres sh -c 'psql -X -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" "$@"' sh "$@"; }
seed_catalogue() { docker compose run --rm --no-deps backend ./node_modules/.bin/tsx prisma/seed.ts --catalogue-only; }
verify() {
  pg -P pager=off <<'SQL'
BEGIN READ ONLY;
SELECT e.code, count(DISTINCT f.id) formations, count(DISTINCT p.id) programmes, count(DISTINCT pm."matiereId") matieres_liees FROM etablissements e LEFT JOIN formations f ON f."etablissementId"=e.id LEFT JOIN specialites s ON s."formationId"=f.id LEFT JOIN programmes p ON p."specialiteId"=s.id LEFT JOIN programme_matieres pm ON pm."programmeId"=p.id GROUP BY e.code ORDER BY e.code;
SELECT e.code,t."statutPublication",count(*) FROM tarifs t JOIN formations f ON f.id=t."formationId" JOIN etablissements e ON e.id=f."etablissementId" GROUP BY e.code,t."statutPublication" ORDER BY e.code,t."statutPublication";
SELECT count(*) AS matieres_sans_programme FROM matieres m WHERE NOT EXISTS (SELECT 1 FROM programme_matieres pm WHERE pm."matiereId"=m.id);
SELECT count(*) AS coefficients_non_null FROM programme_matieres WHERE coefficient IS NOT NULL;
SELECT extversion FROM pg_extension WHERE extname='vector';
ROLLBACK;
SQL
}
case "$mode" in
 update)
   docker compose config --quiet
   docker compose up -d --wait postgres
   backup="$HOME/Bureau/SmartCampus_Avant_Catalogue_$(date +%Y%m%d_%H%M%S).dump"
   mkdir -p "$(dirname "$backup")"
   docker compose exec -T postgres sh -c 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup"
   test -s "$backup"
   docker compose exec -T postgres pg_restore -l < "$backup" >/dev/null
   printf 'Sauvegarde lisible : %s\n' "$backup"
   docker compose build backend frontend
   # La base existante doit déjà avoir les migrations attendues. Pas de reset ni migration automatique.
   docker compose run --rm --no-deps backend ./node_modules/.bin/prisma migrate status
   seed_catalogue
   verify
   docker compose up -d --no-deps backend frontend
   docker compose exec -T frontend npm run build
   ;;
 init)
   # Nouvelle installation seulement. Les .env existants ne sont jamais écrasés.
   python3 catalogue/init_env.py
   docker compose config --quiet
   docker compose up -d --wait postgres
   if [ "$(pg -Atc "SELECT count(*) FROM pg_tables WHERE schemaname='public';")" != 0 ]; then
      echo 'Base non vide : utiliser update, pas init.' >&2; exit 1
   fi
   docker compose build backend frontend
   pg -c 'CREATE EXTENSION IF NOT EXISTS vector;'
   docker compose run --rm --no-deps backend ./node_modules/.bin/prisma migrate deploy
   # Initialisation des comptes du projet uniquement sur la base neuve.
   docker compose run --rm --no-deps backend ./node_modules/.bin/tsx prisma/seed.ts
   verify
   docker compose up -d
   docker compose exec -T frontend npm run build
   ;;
 test)
   docker compose config --quiet
   docker compose up -d --wait postgres
   docker compose build backend
   # Une base temporaire dans le conteneur PostgreSQL, sans accès aux données existantes.
   testdb="sc_catalogue_test_$(date +%s)_$$"
   docker compose exec -T postgres sh -c 'createdb -U "$POSTGRES_USER" "$1"' sh "$testdb"
   cleanup() { docker compose exec -T postgres sh -c 'dropdb -U "$POSTGRES_USER" --if-exists "$1"' sh "$testdb"; }
   trap cleanup EXIT
   docker compose exec -T postgres sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1" -c "CREATE EXTENSION vector;"' sh "$testdb"
   docker compose run --rm --no-deps -e SC_TEST_DB="$testdb" backend sh -ec '
     export DATABASE_URL="$(node -e '\''const u=new URL(process.env.DATABASE_URL); u.pathname="/"+process.env.SC_TEST_DB; process.stdout.write(u.href)'\'')"
     ./node_modules/.bin/prisma migrate deploy
     ./node_modules/.bin/tsx prisma/seed.ts --catalogue-only
     ./node_modules/.bin/tsx prisma/seed.ts --catalogue-only
     ./node_modules/.bin/prisma migrate status'
   result=$(docker compose exec -T postgres sh -c 'psql -X -At -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1"' sh "$testdb" <<'SQL'
SELECT concat_ws(',',(SELECT count(*) FROM etablissements),(SELECT count(*) FROM formations),(SELECT count(*) FROM specialites),(SELECT count(*) FROM programmes),(SELECT count(*) FROM matieres),(SELECT count(*) FROM programme_matieres),(SELECT count(*) FROM tarifs WHERE "statutPublication"='PUBLIE'),(SELECT count(*) FROM users));
SQL
)
   echo "Résultat base neuve : $result"
   [ "$result" = '3,32,22,46,796,796,28,0' ] || { echo 'Résultat différent du catalogue attendu' >&2; exit 1; }
   echo 'Test base neuve + second peuplement : OK. La base temporaire sera supprimée.'
   ;;
 verify) verify ;;
 *) echo 'Usage : bash catalogue.sh {update|init|test|verify}' >&2; exit 2 ;;
esac
