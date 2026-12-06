#!/usr/bin/env bash
# Rebuilds the local catalogue DB from netlify-db/0001-0003, then regenerates and
# applies netlify-db/00NN_catalog_<name>.sql for each batch in
# scripts/data/catalog-batches/ORDER (numbered from 0004). Local Postgres on :5544,
# DATABASE_URL in .env.batch. Never point this at the live database.
set -e
cd /home/user/pumpkhaneh
P="psql -h 127.0.0.1 -p 5544 -U postgres -q -v ON_ERROR_STOP=0"
$P -c "drop schema public cascade; create schema public;" >/dev/null 2>&1 || true
$P -f netlify-db/0001_schema.sql >/dev/null 2>&1 || true
$P -f netlify-db/0002_catalog_data.sql >/dev/null 2>&1 || true
psql -h 127.0.0.1 -p 5544 -U postgres -q -v ON_ERROR_STOP=1 -f netlify-db/0003_hide_brands.sql
n=4
# remove previously generated batch files only (0004 and up; 0002_catalog_data.sql is the base dump)
for f in netlify-db/0*_catalog_*.sql; do
  case "$f" in netlify-db/000[0-3]_*) ;; *) rm -f "$f" ;; esac
done
while read -r name; do
  [ -z "$name" ] && continue
  out=$(printf "netlify-db/%04d_catalog_%s.sql" "$n" "$name")
  DOTENV_CONFIG_PATH=.env.batch npx tsx scripts/build-catalog-batch-sql.mts "$name" "$out"
  psql -h 127.0.0.1 -p 5544 -U postgres -q -v ON_ERROR_STOP=1 -1 -f "$out"
  n=$((n + 1))
done < scripts/data/catalog-batches/ORDER
psql -h 127.0.0.1 -p 5544 -U postgres -At -c "select b.name, count(p.id) from brands b join products p on p.brand_id=b.id where p.source_ref like 'cb-%' group by 1"
