#!/bin/bash
# tests/scripts/run-smoke.sh — FreeRADIUS smoke test: radiusd answers radtest,
# config validates cleanly, composite health is healthy, radiusd runs as freerad,
# and ezx stays PID 1.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$DIR/../compose/smoke.yaml"
SERVICE="freeradius"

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
    cid=$(docker compose -f "$COMPOSE_FILE" ps -aq "$SERVICE" 2>/dev/null | head -1 || true)
    if [ -n "$cid" ]; then
      echo "=== $SERVICE: container log (tail 80)"
      docker compose -f "$COMPOSE_FILE" logs --no-color --tail 80 "$SERVICE" || true
      echo "=== $SERVICE: app log files"
      docker cp "$cid:/opt/containers/logs/." - 2>/dev/null | tar -xO 2>/dev/null | tail -n 80 || true
    fi
  fi
  echo ">>> Cleanup: bringing down compose"
  docker compose -f "$COMPOSE_FILE" down -v > /dev/null 2>&1 || true
}
trap on_exit EXIT

radtestAuth() {
  dc exec -T "$SERVICE" radtest admin smoke-password 127.0.0.1 0 smoke-secret
}

echo "=== FreeRADIUS Smoke Test ==="
echo "Starting container..."
dc up -d --wait --wait-timeout 300
wait_until "RADIUS authentication" 60 radtestAuth

echo ""
echo "Test 1: radtest accepts valid credentials"
radtestAuth | grep -q "Received Access-Accept" || fail "expected Access-Accept"
echo "  PASS"

echo ""
echo "Test 2: radiusd rejects invalid credentials"
if dc exec -T "$SERVICE" radtest admin wrong-password 127.0.0.1 0 smoke-secret >/dev/null 2>&1; then
  fail "expected Access-Reject for wrong password"
fi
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
echo "Test 4: radiusd runs as non-root freerad user"
proc_user="$(dc exec -T "$SERVICE" ps -o user= -C radiusd | tr -d '[:space:]' | head -1)"
[ "$proc_user" = "freerad" ] || fail "radiusd running as '$proc_user', want 'freerad'"
echo "  PASS (user=$proc_user)"

echo ""
echo "Test 5: ezx is PID 1"
pid1="$(dc exec -T "$SERVICE" cat /proc/1/comm | tr -d '[:space:]')"
[ "$pid1" = "ezx" ] || fail "PID 1 is '$pid1', want 'ezx'"
echo "  PASS"

echo ""
echo "=== ALL SMOKE TESTS PASSED ==="
