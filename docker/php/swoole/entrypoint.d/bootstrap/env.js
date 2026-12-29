// env.js — php-swoole environment configuration (single source of truth).
const { env } = require("ezx");

const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const SWOOLE_LOG_DIR = LOG_DIR + "/swoole";

const PHP_USER = env.get("SWOOLE_USER", "www-data");
const PHP_GROUP = env.get("SWOOLE_GROUP", "www-data");
const SWOOLE_BINARY = env.get("SWOOLE_BINARY", "/usr/local/bin/php");
const SWOOLE_SCRIPT = env.get("SWOOLE_SCRIPT", "/var/www/html/server.php");
const SWOOLE_ARGS = env.get("SWOOLE_ARGS", "");
const SWOOLE_PORT = env.get("SWOOLE_PORT", "8081");
const SWOOLE_HEALTH_PATH = env.get("SWOOLE_HEALTH_PATH", "");
const SWOOLE_SHORTNAME = env.bool("SWOOLE_SHORTNAME", false);
const DOCUMENT_ROOT = env.get("PHP_DOCUMENT_ROOT", "/var/www/html");

const DEFAULT_RUN_USER = Number(SWOOLE_PORT) < 1024 ? "root" : PHP_USER;
const DEFAULT_RUN_GROUP = Number(SWOOLE_PORT) < 1024 ? "root" : PHP_GROUP;
const SWOOLE_RUN_USER = env.get("SWOOLE_RUN_USER", DEFAULT_RUN_USER);
const SWOOLE_RUN_GROUP = env.get("SWOOLE_RUN_GROUP", DEFAULT_RUN_GROUP);

const PHP_INI = env.get("PHP_INI", "/usr/local/lib/php.ini");
const PHP_CONF_D = env.get("PHP_CONF_D", "/usr/local/etc/php/conf.d");
const PHP_EXTENSION_DIR = env.get("PHP_EXTENSION_DIR", "/usr/local/lib/php/extension-dir");

const PHP_MEMORY_LIMIT = env.get("PHP_MEMORY_LIMIT", "");
const PHP_UPLOAD_MAX_FILESIZE = env.get("PHP_UPLOAD_MAX_FILESIZE", "");
const PHP_POST_MAX_SIZE = env.get("PHP_POST_MAX_SIZE", "");
const PHP_MAX_EXECUTION_TIME = env.get("PHP_MAX_EXECUTION_TIME", "");
const PHP_MAX_INPUT_TIME = env.get("PHP_MAX_INPUT_TIME", "");
const PHP_TIMEZONE = env.get("PHP_TIMEZONE", "");
const PHP_OPCACHE_ENABLE = env.bool("PHP_OPCACHE_ENABLE", true);
const PHP_OPCACHE_MEMORY = env.get("PHP_OPCACHE_MEMORY", "");
const PHP_OPCACHE_MAX_ACCELERATED_FILES = env.get("PHP_OPCACHE_MAX_ACCELERATED_FILES", "");
const PHP_EXTENSIONS = env.get("PHP_EXTENSIONS", "");

const READY_MAX_ATTEMPTS = env.int("SWOOLE_READY_MAX_ATTEMPTS", 30);
const READY_ATTEMPT_INTERVAL = env.int("SWOOLE_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  SWOOLE_LOG_DIR,
  PHP_USER,
  PHP_GROUP,
  SWOOLE_BINARY,
  SWOOLE_SCRIPT,
  SWOOLE_ARGS,
  SWOOLE_PORT,
  SWOOLE_HEALTH_PATH,
  SWOOLE_SHORTNAME,
  DOCUMENT_ROOT,
  SWOOLE_RUN_USER,
  SWOOLE_RUN_GROUP,
  PHP_INI,
  PHP_CONF_D,
  PHP_EXTENSION_DIR,
  PHP_MEMORY_LIMIT,
  PHP_UPLOAD_MAX_FILESIZE,
  PHP_POST_MAX_SIZE,
  PHP_MAX_EXECUTION_TIME,
  PHP_MAX_INPUT_TIME,
  PHP_TIMEZONE,
  PHP_OPCACHE_ENABLE,
  PHP_OPCACHE_MEMORY,
  PHP_OPCACHE_MAX_ACCELERATED_FILES,
  PHP_EXTENSIONS,
  READY_MAX_ATTEMPTS,
  READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
