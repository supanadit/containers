#!/bin/bash
# tests/scripts/run-smoke.sh — php-apache smoke test: Apache serves PHP, core +
# toggled PECL extensions load cleanly, OPcache works without warnings,
# apache_exporter scrapes /server-status, apt remains available for child
# images, composite health is green, httpd runs as www-data, and ezx is PID 1.
# Works with either Docker or Podman (docker compose / podman compose / podman-compose).
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$DIR/../compose/smoke.yaml"
SERVICE="php-apache"

# Detect container engine and compose implementation.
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
  echo "FAIL: podman found, but no compose provider (podman compose / podman-compose / uvx) is available" >&2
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

checkPhp() {
  cexec curl -fsS http://127.0.0.1:8081/index.php | grep -q '"php_version"'
}

checkExporter() {
  cexec curl -fsS http://127.0.0.1:9117/metrics | grep -q '^apache_up 1'
}

echo "=== php-apache Smoke Test (engine=$ENGINE) ==="
if [ "$COMPOSE_IS_DOCKER" -eq 1 ]; then
  dc up -d --wait --wait-timeout 600
else
  dc up -d
fi
wait_until "Apache serving PHP on :8081" 60 checkPhp

echo ""
echo "Test 1: PHP renders JSON with expected limits and extensions"
payload="$(cexec curl -fsS http://127.0.0.1:8081/index.php)"
printf '%s\n' "$payload" | grep -q '"memory_limit":"256M"' || fail "memory_limit not 256M: $payload"
for ext in mysqli pdo_mysql pdo_pgsql gd intl zip redis memcached imagick "Zend OPcache"; do
  printf '%s\n' "$payload" | grep -q "\"${ext}\":true" || fail "extension '${ext}' not loaded: $payload"
done
echo "  PASS"

echo ""
echo "Test 2: php CLI starts cleanly without OPcache or extension warnings"
php_stderr="$(cexec php -v 2>&1 >/dev/null || true)"
if printf '%s' "$php_stderr" | grep -qiE 'warning|unable to load dynamic library'; then
  printf '%s\n' "$php_stderr"
  fail "php emitted startup warnings"
fi
echo "  PASS"

echo ""
echo "Test 3: apache_exporter reports apache_up 1"
wait_until "apache_exporter metrics" 30 checkExporter
echo "  PASS"

echo ""
echo "Test 4: apt remains installed for child images"
cexec apt-get --version >/dev/null || fail "apt-get missing from base image"
echo "  PASS"

echo ""
echo "Test 5: composite health is healthy"
health="$(cexec curl -fsS http://127.0.0.1:8080/health/comprehensive)" || true
if ! grep -c '"healthy":true' <<<"$health" > /dev/null; then
  printf '%s\n' "$health"
  fail "composite health"
fi
echo "  PASS"

echo ""
echo "Test 6: httpd runs as non-root www-data user"
proc_user="$(cexec ps -o user= -C httpd | awk '{print $1}' | sort -u | tr '\n' ' ' | sed 's/ *$//')"
[ "$proc_user" = "www-data" ] || fail "httpd running as '$proc_user', want 'www-data'"
echo "  PASS (user=$proc_user)"

echo ""
echo "Test 7: ezx is PID 1"
pid1="$(cexec cat /proc/1/comm | tr -d '[:space:]')"
[ "$pid1" = "ezx" ] || fail "PID 1 is '$pid1', want 'ezx'"
echo "  PASS"

echo ""
echo "=== ALL SMOKE TESTS PASSED ==="
