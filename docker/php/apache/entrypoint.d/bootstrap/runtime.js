// runtime.js — wire standalone php-apache env into the shared supervision module.
const { startApache: startSharedApache, startSleep } = require("../../lib/php-apache/runtime");
const {
  APACHE_BIN,
  APACHE_PORT,
  APACHE_RUN_USER,
  APACHE_RUN_GROUP,
  APACHE_USER,
  APACHE_GROUP,
  APACHE_LOG_DIR,
  APACHE_STATUS,
  APACHE_EXPORTER,
  APACHE_EXPORTER_PORT,
  APACHE_READY_MAX_ATTEMPTS,
  APACHE_READY_ATTEMPT_INTERVAL,
} = require("./env");

function startApache() {
  startSharedApache({
    name: "php-apache",
    binaryPath: APACHE_BIN,
    port: APACHE_PORT,
    user: APACHE_RUN_USER,
    group: APACHE_RUN_GROUP,
    logDir: APACHE_LOG_DIR,
    readyMaxAttempts: APACHE_READY_MAX_ATTEMPTS,
    readyInterval: APACHE_READY_ATTEMPT_INTERVAL,
    status: APACHE_STATUS,
    exporter: APACHE_EXPORTER,
    exporterPort: APACHE_EXPORTER_PORT,
    exporterUser: APACHE_USER,
    exporterGroup: APACHE_GROUP,
  });
}

module.exports = {
  startApache,
  startSleep,
};
