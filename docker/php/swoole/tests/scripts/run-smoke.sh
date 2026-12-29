#!/bin/bash
# tests/scripts/run-smoke.sh — php-swoole smoke test: Swoole HTTP coroutine
# server serves JSON on :8081, swoole + core + PECL extensions + Composer + PIE
# work, composite health is green, php runs as www-data, and ezx is PID 1.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$DIR/../compose/smoke.yaml"
SERVICE="php-swoole"

if [ -n "${CONTAINER_ENGINE:-}" ]; then
  ENGINE="$CONTAINER_ENGINE"
elif command -v docker >/dev/null 2>&1; then
  ENGINE="docker"
elif command -v podman >/dev/null 2>&1; then
  ENGINE="podman"
else
  echo "FAIL: neither docker nor podman found in PATH" >&2
  exit 1
fi

COMPOSE_IS_DOCKER=0
if [ "$ENGINE" = "docker" ]; then
  COMPOSE_CMD=(docker compose)
  COMPOSE_IS_DOCKER=1
elif podman compose version >/dev/null 2>&1; then
  COMPOSE_CMD=(podman compose)
elif command -v podman-compose >/dev/null 2>&1; then
  COMPOSE_CMD=(podman-compose)
elif command -v uvx >/dev/null 2>&1; then
  COMPOSE_CMD=(uvx podman-compose)
else
  echo "FAIL: podman found, but no compose provider is available" >&2
  exit 1
fi

dc() { "${COMPOSE_CMD[@]}" -f "$COMPOSE_FILE" "$@"; }
fail() { echo "  FAIL: $1"; exit 1; }

container_id() {
  local cid=""
  cid="$("${COMPOSE_CMD[@]}" -f "$COMPOSE_FILE" ps -q "$SERVICE" 2>/dev/null | head -1 || true)"
  if [ -z "$cid" ]; then
    cid="$("$ENGINE" ps -q --filter "label=com.docker.compose.service=$SERVICE" 2>/dev/null | head -1 || true)"
  fi
  printf '%s' "$cid"
}

cexec() {
  local cid
  cid="$(container_id)"
  [ -n "$cid" ] || return 1
  "$ENGINE" exec -i "$cid" "$@"
}

wait_until() {
  local label="$1" attempts="$2"; shift 2
  local out=""
  for _ in $(seq 1 "$attempts"); do
    if [ -z "$(container_id)" ]; then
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
    cid="$(container_id || true)"
    if [ -z "$cid" ]; then
      cid="$("$ENGINE" ps -aq --filter "label=com.docker.compose.service=$SERVICE" 2>/dev/null | head -1 || true)"
    fi
    if [ -n "$cid" ]; then
      echo "=== $SERVICE: container log (tail 80)"
      "$ENGINE" logs --tail 80 "$cid" || true
      echo "=== $SERVICE: app log files"
      "$ENGINE" cp "$cid:/opt/containers/logs/." - 2>/dev/null | tar -xO 2>/dev/null | tail -n 80 || true
    fi
  fi
  echo ">>> Cleanup: bringing down compose"
  "${COMPOSE_CMD[@]}" -f "$COMPOSE_FILE" down -v > /dev/null 2>&1 || true
}
trap on_exit EXIT

checkSwoole() {
  local out
  out="$(cexec curl -fsS http://127.0.0.1:8081/)"
  grep -q '"swoole_version"' <<<"$out"
}

echo "=== php-swoole Smoke Test (engine=$ENGINE) ==="
if [ "$COMPOSE_IS_DOCKER" -eq 1 ]; then
  dc up -d --wait --wait-timeout 600
else
  dc up -d
fi
wait_until "Swoole HTTP server on :8081" 60 checkSwoole

echo ""
echo "Test 1: Swoole HTTP server returns JSON with swoole + core + PECL extensions, Composer, and PIE"
payload="$(cexec curl -fsS http://127.0.0.1:8081/)"
grep -q '"memory_limit":"256M"' <<<"$payload" || fail "memory_limit not 256M: $payload"
for ext in swoole mysqli pdo_mysql pdo_pgsql pgsql gd intl zip gmp pcntl sockets redis memcached imagick apcu igbinary "Zend OPcache"; do
  grep -q "\"${ext}\":true" <<<"$payload" || fail "extension '${ext}' not loaded: $payload"
done
cexec composer --version >/dev/null || fail "composer not working"
cexec pie --version >/dev/null || fail "pie not working"
echo "  PASS"

echo ""
echo "Test 2: composite health is healthy"
health="$(cexec curl -fsS http://127.0.0.1:8080/health/comprehensive)" || true
grep -q '"healthy":true' <<<"$health" || { printf '%s\n' "$health"; fail "composite health"; }
echo "  PASS"

echo ""
echo "Test 3: Swoole php processes run as non-root www-data user"
proc_user="$(cexec ps -o user= -C php | awk '{print $1}' | sort -u | tr '\n' ' ' | sed 's/ *$//')"
[ "$proc_user" = "www-data" ] || fail "php running as '$proc_user', want 'www-data'"
echo "  PASS (user=$proc_user)"

echo ""
echo "Test 4: ezx is PID 1"
pid1="$(cexec cat /proc/1/comm | tr -d '[:space:]')"
[ "$pid1" = "ezx" ] || fail "PID 1 is '$pid1', want 'ezx'"
echo "  PASS"

echo ""
echo "=== ALL SMOKE TESTS PASSED ==="
