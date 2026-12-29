// directories.js — ensure /opt/containers/* and NGINX/PHP-FPM runtime paths
// exist with www-data ownership (best-effort for read-only mounts).
const { ensureOwned } = require("../../lib/php-fpm/fs");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  NGINX_LOG_DIR,
  NGINX_CONF_DIR,
  NGINX_CONF_D,
  NGINX_DOCUMENT_ROOT,
  PHP_CONF_D,
  WEB_USER,
  WEB_GROUP,
} = require("./env");

const OWNER = WEB_USER + ":" + WEB_GROUP;

function setupDirectories() {
  for (const dir of [
    DATA_DIR,
    CONFIG_DIR,
    LOG_DIR,
    RUN_DIR,
    PHP_FPM_LOG_DIR,
    NGINX_LOG_DIR,
    NGINX_CONF_DIR,
    NGINX_CONF_D,
    RUN_DIR + "/nginx",
    RUN_DIR + "/nginx/client_body",
    RUN_DIR + "/nginx/proxy",
    RUN_DIR + "/nginx/fastcgi",
    RUN_DIR + "/nginx/uwsgi",
    RUN_DIR + "/nginx/scgi",
    NGINX_DOCUMENT_ROOT,
    PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

module.exports = {
  setupDirectories,
  OWNER,
};
