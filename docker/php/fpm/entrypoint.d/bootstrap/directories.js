// directories.js — ensure /opt/containers/* and PHP runtime dirs exist with
// www-data ownership (best-effort for read-only mounts).
const { ensureOwned } = require("../../lib/php-fpm/fs");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  PHP_CONF_D,
  DOCUMENT_ROOT,
  PHP_USER,
  PHP_GROUP,
} = require("./env");

const OWNER = PHP_USER + ":" + PHP_GROUP;

function setupDirectories() {
  for (const dir of [
    DATA_DIR,
    CONFIG_DIR,
    LOG_DIR,
    RUN_DIR,
    PHP_FPM_LOG_DIR,
    PHP_CONF_D,
    DOCUMENT_ROOT,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

module.exports = {
  setupDirectories,
  OWNER,
};
