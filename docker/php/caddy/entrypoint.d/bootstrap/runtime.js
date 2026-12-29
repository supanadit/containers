// runtime.js — wire standalone php-caddy env into shared supervision module.
const { startPhpCaddy: startShared, startSleep } = require("../../lib/php-caddy/runtime");
const env = require("./env");

function startPhpCaddy() {
  startShared({
    fpm: {
      name: "php-fpm",
      binaryPath: env.PHP_FPM_BIN,
      confPath: env.PHP_FPM_CONF,
      listen: env.PHP_FPM_LISTEN,
      user: env.WEB_USER,
      group: env.WEB_GROUP,
      logDir: env.PHP_FPM_LOG_DIR,
      readyMaxAttempts: env.READY_MAX_ATTEMPTS,
      readyInterval: env.READY_ATTEMPT_INTERVAL,
    },
    caddy: {
      name: "caddy",
      fpmNodeName: "php-fpm",
      binaryPath: env.CADDY_BIN,
      confPath: env.CADDY_CONF,
      port: env.CADDY_PORT,
      user: env.CADDY_RUN_USER,
      group: env.CADDY_RUN_GROUP,
      logDir: env.CADDY_LOG_DIR,
      readyMaxAttempts: env.READY_MAX_ATTEMPTS,
      readyInterval: env.READY_ATTEMPT_INTERVAL,
    },
  });
}

module.exports = {
  startPhpCaddy,
  startSleep,
};
