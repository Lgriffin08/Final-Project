#!/usr/bin/env bash
# Starts a throwaway Postgres 16, loads stub-auth.sql + profiles.sql, runs profiles-test.sql.
# Usage: bash run-profiles-test.sh   (from anywhere; no network, no secrets)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
PORT="${PORT:-54329}"
TMP="$(mktemp -d)"

# initdb refuses to run as root: use the postgres OS user when we are root.
as_pg() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$TMP"

cleanup() { as_pg "$PGBIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
trap cleanup EXIT

as_pg "$PGBIN/initdb" -D "$TMP/data" -U postgres -A trust >/dev/null
as_pg "$PGBIN/pg_ctl" -D "$TMP/data" -l "$TMP/pg.log" -w \
  -o "-k $TMP -p $PORT -c listen_addresses=''" start >/dev/null

set +e
psql -h "$TMP" -p "$PORT" -U postgres -d postgres -q -X -v ON_ERROR_STOP=1 \
  -c "set client_min_messages = notice" \
  -f "$HERE/stub-auth.sql" -f "$HERE/profiles.sql" -f "$HERE/profiles-test.sql" 2>&1 \
  | sed -n 's/^psql:.*NOTICE:  //p; s/^NOTICE:  //p; /ERROR/p'
status=${PIPESTATUS[0]}
set -e
[ "$status" = 0 ] && echo "ALL PROFILE CHECKS PASSED" || { echo "FAILED (psql exit $status)"; exit 1; }
