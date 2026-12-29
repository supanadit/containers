// api.js — operator-facing composite health route on EZX_HEALTH_ADDR.
const { api, probe } = require("ezx");
const {
  DATA_DIR,
  NGINX_PORT,
  NGINX_STATUS,
  NGINX_EXPORTER,
  PHP_FPM_LISTEN,
  HEALTHCHECK_PATH,
} = require("./env");
const { parseListenPort } = require("../../lib/php-fpm/phpfpm");

function handleHealth() {
  const fpmProc = probe.process("php-fpm");
  const nginxProc = probe.process("nginx");
  const fpmPort = parseListenPort(PHP_FPM_LISTEN);
  const fpmTcp = fpmProc && fpmPort !== null ? probe.tcp("127.0.0.1", fpmPort) : fpmProc;
  const nginxTcp = nginxProc ? probe.tcp("127.0.0.1", Number(NGINX_PORT)) : false;
  const http =
    HEALTHCHECK_PATH && nginxTcp
      ? probe.http("http://127.0.0.1:" + NGINX_PORT + HEALTHCHECK_PATH, 200)
      : true;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: fpmProc && fpmTcp && nginxProc && nginxTcp && http && disk && zombies,
    checks: {
      phpFpm: fpmProc && fpmTcp,
      nginx: nginxProc && nginxTcp,
      http: HEALTHCHECK_PATH ? http : null,
      disk,
      zombies,
      status: NGINX_STATUS,
      exporter: NGINX_EXPORTER,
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
