// directories.js — ensure /opt/containers/* and Caddy/PHP-FPM runtime paths
// exist with www-data ownership (best-effort for read-only mounts).
const { ensureOwned } = require("../../lib/php-fpm/fs");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  CADDY_LOG_DIR,
  CADDY_DATA_DIR,
  CADDY_CONF_DIR,
  CADDY_CONF_D,
  CADDY_DOCUMENT_ROOT,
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
    CADDY_LOG_DIR,
    CADDY_DATA_DIR,
    CADDY_CONF_DIR,
    CADDY_CONF_D,
    CADDY_DOCUMENT_ROOT,
    PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

module.exports = {
  setupDirectories,
  OWNER,
};
