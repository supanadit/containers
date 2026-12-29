// validation.js — fail-fast checks before side effects.
const { fs, log } = require("ezx");
const { PHP_FPM_BIN, PHP_FPM_PM, PHP_FPM_LISTEN } = require("./env");
const { parseListenPort } = require("../../lib/php-fpm/phpfpm");

function validateEnvironment() {
  if (!fs.exists(PHP_FPM_BIN)) {
    log.error("php-fpm binary not found at " + PHP_FPM_BIN);
    return false;
  }
  if (!["static", "dynamic", "ondemand"].includes(PHP_FPM_PM)) {
    log.error("Invalid PHP_FPM_PM '" + PHP_FPM_PM + "' (expected static, dynamic, or ondemand)");
    return false;
  }
  if (!String(PHP_FPM_LISTEN).startsWith("/") && parseListenPort(PHP_FPM_LISTEN) === null) {
    log.error("Invalid PHP_FPM_LISTEN: " + PHP_FPM_LISTEN);
    return false;
  }
  return true;
}

module.exports = {
  validateEnvironment,
};
