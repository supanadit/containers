// directories.js — ensure /opt/containers/* and Apache/PHP runtime directories
// exist with www-data ownership (best-effort for read-only mounts).
const { ensureOwned } = require("../../lib/php-apache/fs");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  APACHE_LOG_DIR,
  APACHE_SITES_ENABLED,
  APACHE_DOCUMENT_ROOT,
  PHP_CONF_D,
  APACHE_USER,
  APACHE_GROUP,
} = require("./env");

const OWNER = APACHE_USER + ":" + APACHE_GROUP;

function setupDirectories() {
  for (const dir of [
    DATA_DIR,
    CONFIG_DIR,
    CONFIG_DIR + "/apache/conf.d",
    CONFIG_DIR + "/php/conf.d",
    LOG_DIR,
    RUN_DIR,
    APACHE_LOG_DIR,
    APACHE_SITES_ENABLED,
    APACHE_DOCUMENT_ROOT,
    PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

module.exports = {
  setupDirectories,
  OWNER,
};
