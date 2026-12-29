// env.js — php-cli environment configuration (single source of truth).
const { env } = require("ezx");

const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const PHP_CLI_LOG_DIR = LOG_DIR + "/php-cli";

const PHP_USER = env.get("PHP_USER", "www-data");
const PHP_GROUP = env.get("PHP_GROUP", "www-data");
const PHP_CLI_BINARY = env.get("PHP_CLI_BINARY", "/usr/local/bin/php");
const PHP_CLI_SCRIPT = env.get("PHP_CLI_SCRIPT", "");
const PHP_CLI_ARGS = env.get("PHP_CLI_ARGS", "");
const PHP_CLI_RESTART_MODE = env.get("PHP_CLI_RESTART_MODE", "on-failure");
const PHP_CLI_HEALTH_PORT = env.get("PHP_CLI_HEALTH_PORT", "");
const PHP_CLI_HEALTH_PATH = env.get("PHP_CLI_HEALTH_PATH", "");
const DOCUMENT_ROOT = env.get("PHP_DOCUMENT_ROOT", "/var/www/html");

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

const READY_MAX_ATTEMPTS = env.int("PHP_CLI_READY_MAX_ATTEMPTS", 30);
const READY_ATTEMPT_INTERVAL = env.int("PHP_CLI_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_CLI_LOG_DIR,
  PHP_USER,
  PHP_GROUP,
  PHP_CLI_BINARY,
  PHP_CLI_SCRIPT,
  PHP_CLI_ARGS,
  PHP_CLI_RESTART_MODE,
  PHP_CLI_HEALTH_PORT,
  PHP_CLI_HEALTH_PATH,
  DOCUMENT_ROOT,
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
