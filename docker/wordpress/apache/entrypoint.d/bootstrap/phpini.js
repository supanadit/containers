// phpini.js — delegate PHP tuning, OPcache (8.3–8.6 safe), PECL extensions,
// and user overrides (/opt/containers/config/php/{php.ini.user,conf.d/*.ini})
// to the shared php-apache library.
const { env } = require("ezx");
const {
  provisionPhpIni: provisionSharedPhpIni,
  upsertSetting,
} = require("../../lib/php-apache/phpini");
const {
  PHP_INI,
  PHP_MEMORY_LIMIT,
  PHP_UPLOAD_MAX_FILESIZE,
  PHP_POST_MAX_SIZE,
  PHP_MAX_EXECUTION_TIME,
  PHP_MAX_INPUT_TIME,
  PHP_OPCACHE_ENABLE,
  PHP_OPCACHE_MEMORY,
  PHP_OPCACHE_MAX_ACCELERATED_FILES,
} = require("./env");

function provisionPhpIni() {
  provisionSharedPhpIni({
    phpIni: PHP_INI,
    owner: "www-data:www-data",
    memoryLimit: PHP_MEMORY_LIMIT,
    uploadMaxFilesize: PHP_UPLOAD_MAX_FILESIZE,
    postMaxSize: PHP_POST_MAX_SIZE,
    maxExecutionTime: PHP_MAX_EXECUTION_TIME,
    maxInputTime: PHP_MAX_INPUT_TIME,
    timezone: env.get("PHP_TIMEZONE", ""),
    opcacheEnable: PHP_OPCACHE_ENABLE,
    opcacheMemory: PHP_OPCACHE_MEMORY,
    opcacheMaxAcceleratedFiles: PHP_OPCACHE_MAX_ACCELERATED_FILES,
    // Keep WordPress defaults enabled out of the box (overridable via PHP_EXTENSIONS).
    extensions: env.get("PHP_EXTENSIONS", "redis,memcached,imagick"),
  });
}

module.exports = {
  provisionPhpIni,
  upsertSetting,
};
