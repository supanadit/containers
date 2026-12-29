// runtime.js — wire standalone php-fpm env into shared supervision module.
const { startPhpFpm: startSharedPhpFpm, startSleep } = require("../../lib/php-fpm/runtime");
const {
  PHP_FPM_BIN,
  PHP_FPM_CONF,
  PHP_FPM_LISTEN,
  PHP_FPM_LOG_DIR,
  PHP_USER,
  PHP_GROUP,
  PHP_FPM_READY_MAX_ATTEMPTS,
  PHP_FPM_READY_ATTEMPT_INTERVAL,
} = require("./env");

function startPhpFpm() {
  startSharedPhpFpm({
    name: "php-fpm",
    binaryPath: PHP_FPM_BIN,
    confPath: PHP_FPM_CONF,
    listen: PHP_FPM_LISTEN,
    user: PHP_USER,
    group: PHP_GROUP,
    logDir: PHP_FPM_LOG_DIR,
    readyMaxAttempts: PHP_FPM_READY_MAX_ATTEMPTS,
    readyInterval: PHP_FPM_READY_ATTEMPT_INTERVAL,
  });
}

module.exports = {
  startPhpFpm,
  startSleep,
};
