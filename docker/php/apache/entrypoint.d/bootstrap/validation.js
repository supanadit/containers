// validation.js — fail-fast checks before any side effects.
const { fs, log } = require("ezx");
const {
  APACHE_BIN,
  APACHE_CONF,
  APACHE_PORT,
  APACHE_MPM,
} = require("./env");

function validateEnvironment() {
  if (!fs.exists(APACHE_BIN)) {
    log.error("Apache binary not found at " + APACHE_BIN);
    return false;
  }
  if (!fs.exists(APACHE_CONF)) {
    log.error("Apache httpd.conf not found at " + APACHE_CONF);
    return false;
  }
  const port = parseInt(APACHE_PORT, 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    log.error("Invalid APACHE_PORT: " + APACHE_PORT);
    return false;
  }
  if (!["prefork", "worker", "event"].includes(APACHE_MPM)) {
    log.error("Invalid APACHE_MPM '" + APACHE_MPM + "' (expected prefork, worker, or event)");
    return false;
  }
  if (APACHE_MPM !== "prefork") {
    log.warn("APACHE_MPM=" + APACHE_MPM + " selected with non-ZTS mod_php; prefork is recommended");
  }
  return true;
}

module.exports = {
  validateEnvironment,
};
