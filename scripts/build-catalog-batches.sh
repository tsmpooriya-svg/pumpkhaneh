#!/usr/bin/env bash
# Regenerates netlify-db/<NNNN>_catalog_<name>.sql for every batch listed in
# scripts/data/catalog-batches/ORDER (one batch name per line, numbering from 0004).
# Needs DATABASE_URL pointing at a local copy of the catalogue (for spec definitions).
set -euo pipefail
cd "$(dirname "$0")/.."
n=4
while read -r name; do
  [ -z "$name" ] && continue
  out=$(printf "netlify-db/%04d_catalog_%s.sql" "$n" "$name")
  npx tsx scripts/build-catalog-batch-sql.mts "$name" "$out"
  n=$((n + 1))
done < scripts/data/catalog-batches/ORDER
