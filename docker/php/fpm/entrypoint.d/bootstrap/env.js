// env.js — standalone php-fpm environment configuration (single source of truth).
const { env } = require("ezx");

// Directories (volume-normalized under /opt/containers/<category>)
const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const PHP_FPM_LOG_DIR = LOG_DIR + "/php-fpm";

// Identity & paths
const PHP_USER = env.get("PHP_USER", "www-data");
const PHP_GROUP = env.get("PHP_GROUP", "www-data");
const PHP_FPM_BIN = env.get("PHP_FPM_BIN", "/usr/local/sbin/php-fpm");
const PHP_FPM_CONF = env.get("PHP_FPM_CONF", CONFIG_DIR + "/php-fpm.conf");
const PHP_FPM_CUSTOM_CONFIG = env.bool("PHP_FPM_CUSTOM_CONFIG", false);
const PHP_INI = env.get("PHP_INI", "/usr/local/lib/php.ini");
const PHP_CONF_D = env.get("PHP_CONF_D", "/usr/local/etc/php/conf.d");
const PHP_EXTENSION_DIR = env.get("PHP_EXTENSION_DIR", "/usr/local/lib/php/extension-dir");
const DOCUMENT_ROOT = env.get("PHP_DOCUMENT_ROOT", "/var/www/html");

// PHP tuning & optional prebuilt PECL extensions
const PHP_MEMORY_LIMIT = env.get("PHP_MEMORY_LIMIT", "");
const PHP_UPLOAD_MAX_FILESIZE = env.get("PHP_UPLOAD_MAX_FILESIZE", "");
const PHP_POST_MAX_SIZE = env.get("PHP_POST_MAX_SIZE", "");
const PHP_MAX_EXECUTION_TIME = env.get("PHP_MAX_EXECUTION_TIME", "");
const PHP_MAX_INPUT_TIME = env.get("PHP_MAX_INPUT_TIME", "");
const PHP_TIMEZONE = env.get("PHP_TIMEZONE", "");
const PHP_EXPOSE = env.bool("PHP_EXPOSE", false);
const PHP_OPCACHE_ENABLE = env.bool("PHP_OPCACHE_ENABLE", true);
const PHP_OPCACHE_MEMORY = env.get("PHP_OPCACHE_MEMORY", "");
const PHP_OPCACHE_MAX_ACCELERATED_FILES = env.get("PHP_OPCACHE_MAX_ACCELERATED_FILES", "");
const PHP_EXTENSIONS = env.get("PHP_EXTENSIONS", "");

// PHP-FPM pool settings
const PHP_FPM_LISTEN = env.get("PHP_FPM_LISTEN", "0.0.0.0:9000");
const PHP_FPM_PM = env.get("PHP_FPM_PM", "dynamic");
const PHP_FPM_LOW_MEMORY_MODE = env.bool("PHP_FPM_LOW_MEMORY_MODE", false);
const PHP_FPM_MAX_CHILDREN = env.get("PHP_FPM_MAX_CHILDREN", "");
const PHP_FPM_START_SERVERS = env.get("PHP_FPM_START_SERVERS", "");
const PHP_FPM_MIN_SPARE_SERVERS = env.get("PHP_FPM_MIN_SPARE_SERVERS", "");
const PHP_FPM_MAX_SPARE_SERVERS = env.get("PHP_FPM_MAX_SPARE_SERVERS", "");
const PHP_FPM_MAX_REQUESTS = env.get("PHP_FPM_MAX_REQUESTS", "");
const PHP_FPM_PROCESS_IDLE_TIMEOUT = env.get("PHP_FPM_PROCESS_IDLE_TIMEOUT", "10s");
const PHP_FPM_STATUS_PATH = env.get("PHP_FPM_STATUS_PATH", "/fpm-status");
const PHP_FPM_PING_PATH = env.get("PHP_FPM_PING_PATH", "/ping");
const PHP_FPM_LOG_LEVEL = env.get("PHP_FPM_LOG_LEVEL", "notice");
const PHP_FPM_CLEAR_ENV = env.bool("PHP_FPM_CLEAR_ENV", false);

// Readiness & debugging
const PHP_FPM_READY_MAX_ATTEMPTS = env.int("PHP_FPM_READY_MAX_ATTEMPTS", 30);
const PHP_FPM_READY_ATTEMPT_INTERVAL = env.int("PHP_FPM_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  PHP_USER,
  PHP_GROUP,
  PHP_FPM_BIN,
  PHP_FPM_CONF,
  PHP_FPM_CUSTOM_CONFIG,
  PHP_INI,
  PHP_CONF_D,
  PHP_EXTENSION_DIR,
  DOCUMENT_ROOT,
  PHP_MEMORY_LIMIT,
  PHP_UPLOAD_MAX_FILESIZE,
  PHP_POST_MAX_SIZE,
  PHP_MAX_EXECUTION_TIME,
  PHP_MAX_INPUT_TIME,
  PHP_TIMEZONE,
  PHP_EXPOSE,
  PHP_OPCACHE_ENABLE,
  PHP_OPCACHE_MEMORY,
  PHP_OPCACHE_MAX_ACCELERATED_FILES,
  PHP_EXTENSIONS,
  PHP_FPM_LISTEN,
  PHP_FPM_PM,
  PHP_FPM_LOW_MEMORY_MODE,
  PHP_FPM_MAX_CHILDREN,
  PHP_FPM_START_SERVERS,
  PHP_FPM_MIN_SPARE_SERVERS,
  PHP_FPM_MAX_SPARE_SERVERS,
  PHP_FPM_MAX_REQUESTS,
  PHP_FPM_PROCESS_IDLE_TIMEOUT,
  PHP_FPM_STATUS_PATH,
  PHP_FPM_PING_PATH,
  PHP_FPM_LOG_LEVEL,
  PHP_FPM_CLEAR_ENV,
  PHP_FPM_READY_MAX_ATTEMPTS,
  PHP_FPM_READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
