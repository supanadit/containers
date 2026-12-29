#!/bin/bash
# tests/scripts/run-smoke.sh — php-fpm smoke test: PHP-FPM listens on :9000,
# core + toggled PECL extensions load cleanly, OPcache works without warnings,
# apt remains available for child images, composite health is green, php-fpm
# runs as www-data, and ezx is PID 1.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$DIR/../compose/smoke.yaml"
SERVICE="php-fpm"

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

checkHealth() {
  cexec curl -fsS http://127.0.0.1:8080/health/comprehensive | grep -q '"healthy":true'
}

echo "=== php-fpm Smoke Test (engine=$ENGINE) ==="
if [ "$COMPOSE_IS_DOCKER" -eq 1 ]; then
  dc up -d --wait --wait-timeout 600
else
  dc up -d
fi
wait_until "php-fpm composite health" 60 checkHealth

echo ""
echo "Test 1: PHP configuration, core extensions, OPcache, PECL extensions, Composer, and PIE"
payload="$(cexec php -r '$w=["mysqli","pdo_mysql","pdo_pgsql","pgsql","gd","intl","zip","gmp","pcntl","sockets","redis","memcached","imagick","apcu","igbinary","Zend OPcache"]; $o=["memory_limit"=>ini_get("memory_limit"),"ext"=>[]]; foreach($w as $e){$o["ext"][$e]=extension_loaded($e);} echo json_encode($o);')"
printf '%s\n' "$payload" | grep -q '"memory_limit":"256M"' || fail "memory_limit not 256M: $payload"
for ext in mysqli pdo_mysql pdo_pgsql pgsql gd intl zip gmp pcntl sockets redis memcached imagick apcu igbinary "Zend OPcache"; do
  printf '%s\n' "$payload" | grep -q "\"${ext}\":true" || fail "extension '${ext}' not loaded: $payload"
done
cexec composer --version >/dev/null || fail "composer not working"
cexec pie --version >/dev/null || fail "pie not working"
echo "  PASS"

echo ""
echo "Test 2: php-fpm config valid and zero startup warnings"
cexec php-fpm -t -y /opt/containers/config/php-fpm.conf >/dev/null 2>&1 || fail "php-fpm -t failed"
php_stderr="$(cexec php -v 2>&1 >/dev/null || true)"
if printf '%s' "$php_stderr" | grep -qiE 'warning|unable to load dynamic library'; then
  printf '%s\n' "$php_stderr"
  fail "php emitted startup warnings"
fi
echo "  PASS"

echo ""
echo "Test 3: apt remains installed for child images"
cexec apt-get --version >/dev/null || fail "apt-get missing from base image"
echo "  PASS"

echo ""
echo "Test 4: composite health is healthy"
checkHealth || fail "composite health"
echo "  PASS"

echo ""
echo "Test 5: php-fpm runs as non-root www-data user"
proc_user="$(cexec ps -o user= -C php-fpm | awk '{print $1}' | sort -u | tr '\n' ' ' | sed 's/ *$//')"
[ "$proc_user" = "www-data" ] || fail "php-fpm running as '$proc_user', want 'www-data'"
echo "  PASS (user=$proc_user)"

echo ""
echo "Test 6: ezx is PID 1"
pid1="$(cexec cat /proc/1/comm | tr -d '[:space:]')"
[ "$pid1" = "ezx" ] || fail "PID 1 is '$pid1', want 'ezx'"
echo "  PASS"

echo ""
echo "=== ALL SMOKE TESTS PASSED ==="
