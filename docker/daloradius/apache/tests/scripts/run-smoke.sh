#!/bin/bash
# tests/scripts/run-smoke.sh — daloRADIUS smoke test: schema imported into
# MariaDB, operators (4080) and users (3080) portals serve PHP, composite health
# is healthy, httpd runs as www-data, and ezx stays PID 1.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$DIR/../compose/smoke.yaml"
SERVICE="daloradius"

dc() { docker compose -f "$COMPOSE_FILE" "$@"; }
fail() { echo "  FAIL: $1"; exit 1; }

wait_until() {
  local label="$1" attempts="$2"; shift 2
  local out=""
  for _ in $(seq 1 "$attempts"); do
    if ! docker compose -f "$COMPOSE_FILE" ps -q "$SERVICE" 2>/dev/null | grep -c . > /dev/null; then
      echo "  FAIL: $label: container exited while waiting"; return 1
    fi
    if out=$("$@" 2>&1); then echo "  ready: $label"; return 0; fi
    sleep 2
  done
  printf '%s\n' "$out" | tail -n 20
  fail "$label did not become ready"
}

on_exit() {
  local rc=$?
  if [ $rc -ne 0 ]; then
    for s in db "$SERVICE"; do
      cid=$(docker compose -f "$COMPOSE_FILE" ps -aq "$s" 2>/dev/null | head -1 || true)
      [ -n "$cid" ] || continue
      echo "=== $s: container log (tail 80)"
      docker compose -f "$COMPOSE_FILE" logs --no-color --tail 80 "$s" || true
      echo "=== $s: app log files"
      docker cp "$cid:/opt/containers/logs/." - 2>/dev/null | tar -xO 2>/dev/null | tail -n 80 || true
    done
  fi
  echo ">>> Cleanup: bringing down compose"
  docker compose -f "$COMPOSE_FILE" down -v > /dev/null 2>&1 || true
}
trap on_exit EXIT

checkPortal() {
  local port="$1"
  local code
  code="$(dc exec -T "$SERVICE" curl -sSL -o /dev/null -w '%{http_code}' "http://127.0.0.1:${port}/")"
  [ "$code" = "200" ]
}

echo "=== daloRADIUS Smoke Test ==="
dc up -d --wait --wait-timeout 600
wait_until "operators portal (4080)" 60 checkPortal 4080
wait_until "users portal (3080)" 60 checkPortal 3080

echo ""
echo "Test 1: daloradius.conf.php persisted under /opt/containers/config"
dc exec -T "$SERVICE" grep -q "CONFIG_DB_NAME" /opt/containers/config/daloradius.conf.php \
  || fail "daloradius.conf.php missing CONFIG_DB_NAME"
echo "  PASS"

echo ""
echo "Test 2: MariaDB schema imported (operators and radcheck tables exist)"
dc exec -T db mariadb -uradius -pradius-password radius -e "SELECT 1 FROM operators LIMIT 1;" >/dev/null \
  || fail "operators table missing"
dc exec -T db mariadb -uradius -pradius-password radius -e "SELECT 1 FROM radcheck LIMIT 1;" >/dev/null \
  || fail "radcheck table missing"
echo "  PASS"

echo ""
echo "Test 3: composite health is healthy"
health="$(dc exec -T "$SERVICE" curl -fsS http://127.0.0.1:8080/health/comprehensive)" || true
if ! grep -c '"healthy":true' <<<"$health" > /dev/null; then
  printf '%s\n' "$health"
  fail "composite health"
fi
echo "  PASS"

echo ""
echo "Test 4: httpd runs as non-root www-data user"
proc_user="$(dc exec -T "$SERVICE" ps -o user= -C httpd | tr -d '[:space:]' | head -1)"
[ "$proc_user" = "www-data" ] || fail "httpd running as '$proc_user', want 'www-data'"
echo "  PASS (user=$proc_user)"

echo ""
echo "Test 5: ezx is PID 1"
pid1="$(dc exec -T "$SERVICE" cat /proc/1/comm | tr -d '[:space:]')"
[ "$pid1" = "ezx" ] || fail "PID 1 is '$pid1', want 'ezx'"
echo "  PASS"

echo ""
echo "=== ALL SMOKE TESTS PASSED ==="
