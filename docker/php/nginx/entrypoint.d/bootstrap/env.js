// env.js — standalone php-nginx environment configuration (single source of truth).
const { env } = require("ezx");

// Directories (volume-normalized under /opt/containers/<category>)
const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const PHP_FPM_LOG_DIR = LOG_DIR + "/php-fpm";
const NGINX_LOG_DIR = LOG_DIR + "/nginx";
const NGINX_CONF_DIR = CONFIG_DIR + "/nginx";
const NGINX_CONF_D = NGINX_CONF_DIR + "/conf.d";

// Identity & paths
const WEB_USER = env.get("NGINX_USER", "www-data");
const WEB_GROUP = env.get("NGINX_GROUP", "www-data");
const NGINX_BIN = env.get("NGINX_BIN", "/usr/local/nginx/sbin/nginx");
const NGINX_CONF = env.get("NGINX_CONF", NGINX_CONF_DIR + "/nginx.conf");
const NGINX_CUSTOM_CONFIG = env.bool("NGINX_CUSTOM_CONFIG", false);
const NGINX_WRITE_DEFAULT_SITE = env.bool("NGINX_WRITE_DEFAULT_SITE", true);
const NGINX_PORT = env.get("NGINX_PORT", "80");
const NGINX_DOCUMENT_ROOT = env.get("NGINX_DOCUMENT_ROOT", "/var/www/html");
const NGINX_SERVER_NAME = env.get("NGINX_SERVER_NAME", "_");
const NGINX_INDEX_FILES = env.get("NGINX_INDEX_FILES", "index.php index.html index.htm");
const NGINX_FRONT_CONTROLLER = env.bool("NGINX_FRONT_CONTROLLER", true);
const NGINX_WORKER_PROCESSES = env.get("NGINX_WORKER_PROCESSES", "auto");
const NGINX_WORKER_CONNECTIONS = env.get("NGINX_WORKER_CONNECTIONS", "1024");
const NGINX_CLIENT_MAX_BODY_SIZE = env.get("NGINX_CLIENT_MAX_BODY_SIZE", "64m");

const DEFAULT_RUN_USER = Number(NGINX_PORT) < 1024 ? "root" : WEB_USER;
const DEFAULT_RUN_GROUP = Number(NGINX_PORT) < 1024 ? "root" : WEB_GROUP;
const NGINX_RUN_USER = env.get("NGINX_RUN_USER", DEFAULT_RUN_USER);
const NGINX_RUN_GROUP = env.get("NGINX_RUN_GROUP", DEFAULT_RUN_GROUP);

const PHP_FPM_BIN = env.get("PHP_FPM_BIN", "/usr/local/sbin/php-fpm");
const PHP_FPM_CONF = env.get("PHP_FPM_CONF", CONFIG_DIR + "/php-fpm.conf");
const PHP_FPM_LISTEN = env.get("PHP_FPM_LISTEN", "127.0.0.1:9000");
const PHP_INI = env.get("PHP_INI", "/usr/local/lib/php.ini");
const PHP_CONF_D = env.get("PHP_CONF_D", "/usr/local/etc/php/conf.d");
const PHP_EXTENSION_DIR = env.get("PHP_EXTENSION_DIR", "/usr/local/lib/php/extension-dir");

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
const PHP_FPM_PM = env.get("PHP_FPM_PM", "dynamic");
const PHP_FPM_LOW_MEMORY_MODE = env.bool("PHP_FPM_LOW_MEMORY_MODE", false);
const PHP_FPM_MAX_CHILDREN = env.get("PHP_FPM_MAX_CHILDREN", "");
const PHP_FPM_START_SERVERS = env.get("PHP_FPM_START_SERVERS", "");
const PHP_FPM_MIN_SPARE_SERVERS = env.get("PHP_FPM_MIN_SPARE_SERVERS", "");
const PHP_FPM_MAX_SPARE_SERVERS = env.get("PHP_FPM_MAX_SPARE_SERVERS", "");
const PHP_FPM_MAX_REQUESTS = env.get("PHP_FPM_MAX_REQUESTS", "");
const PHP_FPM_PROCESS_IDLE_TIMEOUT = env.get("PHP_FPM_PROCESS_IDLE_TIMEOUT", "10s");
const PHP_FPM_LOG_LEVEL = env.get("PHP_FPM_LOG_LEVEL", "notice");
const PHP_FPM_CLEAR_ENV = env.bool("PHP_FPM_CLEAR_ENV", false);

// Status, exporter, security baseline & performance
const NGINX_STATUS = env.bool("NGINX_STATUS", false);
const NGINX_STATUS_PORT = env.get("NGINX_STATUS_PORT", "8082");
const NGINX_EXPORTER = env.bool("NGINX_EXPORTER", false);
const NGINX_EXPORTER_PORT = env.get("NGINX_EXPORTER_PORT", "9113");

const IS_SECURITY_BASELINE = env.bool("IS_SECURITY_BASELINE", false);
const IS_HIDE_SERVER_INFO = env.bool("IS_HIDE_SERVER_INFO", IS_SECURITY_BASELINE);
const IS_SECURITY_HEADERS = env.bool("IS_SECURITY_HEADERS", IS_SECURITY_BASELINE);
const IS_HSTS = env.bool("IS_HSTS", false);
const TRUSTED_PROXY_IPS = env.get("TRUSTED_PROXY_IPS", "");

const IS_COMPRESSION = env.bool("IS_COMPRESSION", false);
const IS_EXPIRES_CACHING = env.bool("IS_EXPIRES_CACHING", false);
const NGINX_COMPRESS_TYPES = env.get("NGINX_COMPRESS_TYPES", "");
const NGINX_EXPIRES_ASSETS = env.get("NGINX_EXPIRES_ASSETS", "");

// Health, readiness & debugging
const HEALTHCHECK_PATH = env.get("HEALTHCHECK_PATH", "");
const READY_MAX_ATTEMPTS = env.int("NGINX_READY_MAX_ATTEMPTS", 30);
const READY_ATTEMPT_INTERVAL = env.int("NGINX_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  NGINX_LOG_DIR,
  NGINX_CONF_DIR,
  NGINX_CONF_D,
  WEB_USER,
  WEB_GROUP,
  NGINX_BIN,
  NGINX_CONF,
  NGINX_CUSTOM_CONFIG,
  NGINX_WRITE_DEFAULT_SITE,
  NGINX_PORT,
  NGINX_DOCUMENT_ROOT,
  NGINX_SERVER_NAME,
  NGINX_INDEX_FILES,
  NGINX_FRONT_CONTROLLER,
  NGINX_WORKER_PROCESSES,
  NGINX_WORKER_CONNECTIONS,
  NGINX_CLIENT_MAX_BODY_SIZE,
  NGINX_RUN_USER,
  NGINX_RUN_GROUP,
  PHP_FPM_BIN,
  PHP_FPM_CONF,
  PHP_FPM_LISTEN,
  PHP_INI,
  PHP_CONF_D,
  PHP_EXTENSION_DIR,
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
  PHP_FPM_PM,
  PHP_FPM_LOW_MEMORY_MODE,
  PHP_FPM_MAX_CHILDREN,
  PHP_FPM_START_SERVERS,
  PHP_FPM_MIN_SPARE_SERVERS,
  PHP_FPM_MAX_SPARE_SERVERS,
  PHP_FPM_MAX_REQUESTS,
  PHP_FPM_PROCESS_IDLE_TIMEOUT,
  PHP_FPM_LOG_LEVEL,
  PHP_FPM_CLEAR_ENV,
  NGINX_STATUS,
  NGINX_STATUS_PORT,
  NGINX_EXPORTER,
  NGINX_EXPORTER_PORT,
  IS_SECURITY_BASELINE,
  IS_HIDE_SERVER_INFO,
  IS_SECURITY_HEADERS,
  IS_HSTS,
  TRUSTED_PROXY_IPS,
  IS_COMPRESSION,
  IS_EXPIRES_CACHING,
  NGINX_COMPRESS_TYPES,
  NGINX_EXPIRES_ASSETS,
  HEALTHCHECK_PATH,
  READY_MAX_ATTEMPTS,
  READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
