// api.js — operator-facing composite health route on EZX_HEALTH_ADDR.
const { api, fs, probe } = require("ezx");
const { DATA_DIR, PHP_FPM_LISTEN } = require("./env");
const { parseListenPort } = require("../../lib/php-fpm/phpfpm");

function handleHealth() {
  const proc = probe.process("php-fpm");
  const port = parseListenPort(PHP_FPM_LISTEN);
  const listen = proc
    ? port !== null
      ? probe.tcp("127.0.0.1", port)
      : fs.exists(PHP_FPM_LISTEN)
    : false;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && listen && disk && zombies,
    checks: {
      process: proc,
      listen,
      disk,
      zombies,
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
