// validation.js — fail-fast checks before side effects.
const { fs, log } = require("ezx");
const { CADDY_BIN, PHP_FPM_BIN, CADDY_PORT, PHP_FPM_PM } = require("./env");

function validateEnvironment() {
  if (!fs.exists(PHP_FPM_BIN)) {
    log.error("php-fpm binary not found at " + PHP_FPM_BIN);
    return false;
  }
  if (!fs.exists(CADDY_BIN)) {
    log.error("caddy binary not found at " + CADDY_BIN);
    return false;
  }
  const port = parseInt(CADDY_PORT, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    log.error("Invalid CADDY_PORT: " + CADDY_PORT);
    return false;
  }
  if (!["static", "dynamic", "ondemand"].includes(PHP_FPM_PM)) {
    log.error("Invalid PHP_FPM_PM: " + PHP_FPM_PM);
    return false;
  }
  return true;
}

module.exports = {
  validateEnvironment,
};
