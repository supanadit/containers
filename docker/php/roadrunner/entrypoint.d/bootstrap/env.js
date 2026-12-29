// env.js — php-roadrunner environment configuration (single source of truth).
const { env } = require("ezx");

const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const RR_LOG_DIR = LOG_DIR + "/roadrunner";
const RR_CONF_DIR = CONFIG_DIR + "/roadrunner";

const WEB_USER = env.get("RR_USER", "www-data");
const WEB_GROUP = env.get("RR_GROUP", "www-data");
const RR_BIN = env.get("RR_BIN", "/usr/local/bin/rr");
const RR_CONFIG = env.get("RR_CONFIG", RR_CONF_DIR + "/rr.yaml");
const RR_CUSTOM_CONFIG = env.bool("RR_CUSTOM_CONFIG", false);
const RR_PORT = env.get("RR_PORT", "80");
const RR_STATUS_PORT = env.get("RR_STATUS_PORT", "2114");
const RR_METRICS = env.bool("RR_METRICS", false);
const RR_METRICS_PORT = env.get("RR_METRICS_PORT", "2112");
const RR_RPC_PORT = env.get("RR_RPC_PORT", "6001");
const RR_WORKER_COMMAND = env.get("RR_WORKER_COMMAND", "");
const RR_NUM_WORKERS = env.get("RR_NUM_WORKERS", "0");
const RR_MAX_JOBS = env.get("RR_MAX_JOBS", "0");
const RR_LOG_LEVEL = env.get("RR_LOG_LEVEL", "info");
const DOCUMENT_ROOT = env.get("PHP_DOCUMENT_ROOT", "/var/www/html");

const DEFAULT_RUN_USER = RR_WORKER_COMMAND && Number(RR_PORT) < 1024 ? "root" : WEB_USER;
const DEFAULT_RUN_GROUP = RR_WORKER_COMMAND && Number(RR_PORT) < 1024 ? "root" : WEB_GROUP;
const RR_RUN_USER = env.get("RR_RUN_USER", DEFAULT_RUN_USER);
const RR_RUN_GROUP = env.get("RR_RUN_GROUP", DEFAULT_RUN_GROUP);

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

const READY_MAX_ATTEMPTS = env.int("RR_READY_MAX_ATTEMPTS", 30);
const READY_ATTEMPT_INTERVAL = env.int("RR_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  RR_LOG_DIR,
  RR_CONF_DIR,
  WEB_USER,
  WEB_GROUP,
  RR_BIN,
  RR_CONFIG,
  RR_CUSTOM_CONFIG,
  RR_PORT,
  RR_STATUS_PORT,
  RR_METRICS,
  RR_METRICS_PORT,
  RR_RPC_PORT,
  RR_WORKER_COMMAND,
  RR_NUM_WORKERS,
  RR_MAX_JOBS,
  RR_LOG_LEVEL,
  DOCUMENT_ROOT,
  RR_RUN_USER,
  RR_RUN_GROUP,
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
