// runtime.js — wire standalone php-nginx env into shared supervision module.
const { startPhpNginx: startShared, startSleep } = require("../../lib/php-nginx/runtime");
const env = require("./env");

function startPhpNginx() {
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
    nginx: {
      name: "nginx",
      fpmNodeName: "php-fpm",
      binaryPath: env.NGINX_BIN,
      confPath: env.NGINX_CONF,
      port: env.NGINX_PORT,
      user: env.NGINX_RUN_USER,
      group: env.NGINX_RUN_GROUP,
      logDir: env.NGINX_LOG_DIR,
      readyMaxAttempts: env.READY_MAX_ATTEMPTS,
      readyInterval: env.READY_ATTEMPT_INTERVAL,
    },
    status: env.NGINX_STATUS,
    exporter: env.NGINX_EXPORTER,
    exporterOpts: {
      nginxNodeName: "nginx",
      statusPort: env.NGINX_STATUS_PORT,
      exporterPort: env.NGINX_EXPORTER_PORT,
      logDir: env.NGINX_LOG_DIR,
      user: env.WEB_USER,
      group: env.WEB_GROUP,
    },
  });
}

module.exports = {
  startPhpNginx,
  startSleep,
};
