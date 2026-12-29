// api.js — operator-facing composite health route on EZX_HEALTH_ADDR.
const { api, probe } = require("ezx");
const {
  DATA_DIR,
  APACHE_PORT,
  APACHE_STATUS,
  APACHE_EXPORTER,
  HEALTHCHECK_PATH,
} = require("./env");

function handleHealth() {
  const proc = probe.process("httpd");
  const tcp = proc ? probe.tcp("127.0.0.1", Number(APACHE_PORT)) : false;
  const http =
    HEALTHCHECK_PATH && tcp
      ? probe.http("http://127.0.0.1:" + APACHE_PORT + HEALTHCHECK_PATH, 200)
      : true;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && tcp && http && disk && zombies,
    checks: {
      process: proc,
      tcp,
      http: HEALTHCHECK_PATH ? http : null,
      disk,
      zombies,
      status: APACHE_STATUS,
      exporter: APACHE_EXPORTER,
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
