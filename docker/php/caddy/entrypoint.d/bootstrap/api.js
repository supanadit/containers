// api.js — operator-facing composite health route on EZX_HEALTH_ADDR.
const { api, probe } = require("ezx");
const {
  DATA_DIR,
  CADDY_PORT,
  CADDY_METRICS,
  PHP_FPM_LISTEN,
  HEALTHCHECK_PATH,
} = require("./env");
const { parseListenPort } = require("../../lib/php-fpm/phpfpm");

function handleHealth() {
  const fpmProc = probe.process("php-fpm");
  const caddyProc = probe.process("caddy");
  const fpmPort = parseListenPort(PHP_FPM_LISTEN);
  const fpmTcp = fpmProc && fpmPort !== null ? probe.tcp("127.0.0.1", fpmPort) : fpmProc;
  const caddyTcp = caddyProc ? probe.tcp("127.0.0.1", Number(CADDY_PORT)) : false;
  const http =
    HEALTHCHECK_PATH && caddyTcp
      ? probe.http("http://127.0.0.1:" + CADDY_PORT + HEALTHCHECK_PATH, 200)
      : true;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: fpmProc && fpmTcp && caddyProc && caddyTcp && http && disk && zombies,
    checks: {
      phpFpm: fpmProc && fpmTcp,
      caddy: caddyProc && caddyTcp,
      http: HEALTHCHECK_PATH ? http : null,
      disk,
      zombies,
      metrics: CADDY_METRICS,
    },
  };
}

function registerOpsRoutes() {
  api.get("/health/comprehensive", () => handleHealth());
}

module.exports = {
  registerOpsRoutes,
  handleHealth,
};
