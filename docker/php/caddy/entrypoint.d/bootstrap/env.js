// env.js — standalone php-caddy environment configuration (single source of truth).
const { env } = require("ezx");

// Directories (volume-normalized under /opt/containers/<category>)
const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const PHP_FPM_LOG_DIR = LOG_DIR + "/php-fpm";
const CADDY_LOG_DIR = LOG_DIR + "/caddy";
const CADDY_DATA_DIR = DATA_DIR + "/caddy";
const CADDY_CONF_DIR = CONFIG_DIR + "/caddy";
const CADDY_CONF_D = CADDY_CONF_DIR + "/conf.d";

// Identity & paths
const WEB_USER = env.get("CADDY_USER", "www-data");
const WEB_GROUP = env.get("CADDY_GROUP", "www-data");
const CADDY_BIN = env.get("CADDY_BIN", "/usr/local/bin/caddy");
const CADDY_CONF = env.get("CADDY_CONF", CADDY_CONF_DIR + "/Caddyfile");
const CADDY_CUSTOM_CONFIG = env.bool("CADDY_CUSTOM_CONFIG", false);
const CADDY_PORT = env.get("CADDY_PORT", "80");
const CADDY_SITE_ADDRESS = env.get("CADDY_SITE_ADDRESS", "");
const CADDY_DOCUMENT_ROOT = env.get("CADDY_DOCUMENT_ROOT", "/var/www/html");
const CADDY_AUTO_HTTPS = env.bool("CADDY_AUTO_HTTPS", false);
const CADDY_METRICS = env.bool("CADDY_METRICS", false);
const CADDY_METRICS_PORT = env.get("CADDY_METRICS_PORT", "2019");

const DEFAULT_RUN_USER = Number(CADDY_PORT) < 1024 ? "root" : WEB_USER;
const DEFAULT_RUN_GROUP = Number(CADDY_PORT) < 1024 ? "root" : WEB_GROUP;
const CADDY_RUN_USER = env.get("CADDY_RUN_USER", DEFAULT_RUN_USER);
const CADDY_RUN_GROUP = env.get("CADDY_RUN_GROUP", DEFAULT_RUN_GROUP);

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

// Security baseline & performance
const IS_SECURITY_BASELINE = env.bool("IS_SECURITY_BASELINE", false);
const IS_HIDE_SERVER_INFO = env.bool("IS_HIDE_SERVER_INFO", IS_SECURITY_BASELINE);
const IS_SECURITY_HEADERS = env.bool("IS_SECURITY_HEADERS", IS_SECURITY_BASELINE);
const IS_HSTS = env.bool("IS_HSTS", false);
const TRUSTED_PROXY_IPS = env.get("TRUSTED_PROXY_IPS", "");
const IS_COMPRESSION = env.bool("IS_COMPRESSION", false);
const IS_EXPIRES_CACHING = env.bool("IS_EXPIRES_CACHING", false);

// Health, readiness & debugging
const HEALTHCHECK_PATH = env.get("HEALTHCHECK_PATH", "");
const READY_MAX_ATTEMPTS = env.int("CADDY_READY_MAX_ATTEMPTS", 30);
const READY_ATTEMPT_INTERVAL = env.int("CADDY_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  PHP_FPM_LOG_DIR,
  CADDY_LOG_DIR,
  CADDY_DATA_DIR,
  CADDY_CONF_DIR,
  CADDY_CONF_D,
  WEB_USER,
  WEB_GROUP,
  CADDY_BIN,
  CADDY_CONF,
  CADDY_CUSTOM_CONFIG,
  CADDY_PORT,
  CADDY_SITE_ADDRESS,
  CADDY_DOCUMENT_ROOT,
  CADDY_AUTO_HTTPS,
  CADDY_METRICS,
  CADDY_METRICS_PORT,
  CADDY_RUN_USER,
  CADDY_RUN_GROUP,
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
  IS_SECURITY_BASELINE,
  IS_HIDE_SERVER_INFO,
  IS_SECURITY_HEADERS,
  IS_HSTS,
  TRUSTED_PROXY_IPS,
  IS_COMPRESSION,
  IS_EXPIRES_CACHING,
  HEALTHCHECK_PATH,
  READY_MAX_ATTEMPTS,
  READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
