// env.js — standalone php-apache environment configuration (single source of truth).
const { env } = require("ezx");

// ---------------------------------------------------------------------------
// Directories (volume-normalized under /opt/containers/<category>)
// ---------------------------------------------------------------------------
const DATA_DIR = env.get("PHP_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("PHP_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PHP_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PHP_RUN_DIR", "/opt/containers/run");
const APACHE_LOG_DIR = LOG_DIR + "/apache";

// ---------------------------------------------------------------------------
// Identity & paths
// ---------------------------------------------------------------------------
const APACHE_USER = env.get("APACHE_USER", "www-data");
const APACHE_GROUP = env.get("APACHE_GROUP", "www-data");
const APACHE_ROOT = env.get("APACHE_ROOT", "/usr/local/apache2");
const APACHE_BIN = env.get("APACHE_BIN", APACHE_ROOT + "/bin/httpd");
const APACHE_CONF = env.get("APACHE_CONF", APACHE_ROOT + "/conf/httpd.conf");
const APACHE_MPM_CONF = env.get("APACHE_MPM_CONF", APACHE_ROOT + "/conf/extra/httpd-mpm.conf");
const APACHE_STATUS_CONF = env.get("APACHE_STATUS_CONF", APACHE_ROOT + "/conf/extra/httpd-status.conf");
const APACHE_SECURITY_CONF = env.get("APACHE_SECURITY_CONF", APACHE_ROOT + "/conf/extra/httpd-security.conf");
const APACHE_PERFORMANCE_CONF = env.get("APACHE_PERFORMANCE_CONF", APACHE_ROOT + "/conf/extra/httpd-performance.conf");
const APACHE_SITES_ENABLED = APACHE_ROOT + "/conf/sites-enabled";
const APACHE_DOCUMENT_ROOT = env.get("APACHE_DOCUMENT_ROOT", "/var/www/html");
const APACHE_SERVER_NAME = env.get("APACHE_SERVER_NAME", "localhost");
const APACHE_ALLOW_OVERRIDE = env.get("APACHE_ALLOW_OVERRIDE", "All");
const APACHE_DIRECTORY_INDEX = env.get("APACHE_DIRECTORY_INDEX", "index.php index.html");
const APACHE_PORT = env.get("APACHE_PORT", "80");

// Privileged ports (<1024) need the httpd master to start as root and drop
// worker processes to APACHE_USER/APACHE_GROUP. Unprivileged ports run httpd
// directly as APACHE_USER unless explicitly overridden.
const DEFAULT_RUN_USER = Number(APACHE_PORT) < 1024 ? "root" : APACHE_USER;
const DEFAULT_RUN_GROUP = Number(APACHE_PORT) < 1024 ? "root" : APACHE_GROUP;
const APACHE_RUN_USER = env.get("APACHE_RUN_USER", DEFAULT_RUN_USER);
const APACHE_RUN_GROUP = env.get("APACHE_RUN_GROUP", DEFAULT_RUN_GROUP);

const PHP_INI = env.get("PHP_INI", "/usr/local/lib/php.ini");
const PHP_CONF_D = env.get("PHP_CONF_D", "/usr/local/etc/php/conf.d");
const PHP_EXTENSION_DIR = env.get("PHP_EXTENSION_DIR", "/usr/local/lib/php/extension-dir");

// ---------------------------------------------------------------------------
// PHP tuning & optional prebuilt PECL extensions
// ---------------------------------------------------------------------------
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
// Comma/space-separated prebuilt shared PECL extensions (e.g. "redis,memcached,imagick").
const PHP_EXTENSIONS = env.get("PHP_EXTENSIONS", "");

// ---------------------------------------------------------------------------
// Apache MPM (defaults to prefork — safe for non-ZTS mod_php)
// ---------------------------------------------------------------------------
const APACHE_MPM = env.get("APACHE_MPM", "prefork");
const APACHE_LOW_MEMORY_MODE = env.bool("APACHE_LOW_MEMORY_MODE", false);
const APACHE_INCLUDE_CONFIG_MPM = env.bool("APACHE_INCLUDE_CONFIG_MPM", false);
const APACHE_CUSTOM_MPM = env.bool("APACHE_CUSTOM_MPM", false);
const APACHE_MPM_PREFORK_START_SERVERS = env.get("APACHE_MPM_PREFORK_START_SERVERS", "");
const APACHE_MPM_PREFORK_MIN_SPARE_SERVERS = env.get("APACHE_MPM_PREFORK_MIN_SPARE_SERVERS", "");
const APACHE_MPM_PREFORK_MAX_SPARE_SERVERS = env.get("APACHE_MPM_PREFORK_MAX_SPARE_SERVERS", "");
const APACHE_MPM_PREFORK_MAX_REQUEST_WORKERS = env.get("APACHE_MPM_PREFORK_MAX_REQUEST_WORKERS", "");
const APACHE_MPM_PREFORK_MAX_REQUESTS_PER_CHILD = env.get("APACHE_MPM_PREFORK_MAX_REQUESTS_PER_CHILD", "");

// ---------------------------------------------------------------------------
// Optional status, exporter, security baseline & performance tuning
// ---------------------------------------------------------------------------
const APACHE_STATUS = env.bool("APACHE_STATUS", false);
const APACHE_STATUS_PUBLIC = env.bool("APACHE_STATUS_PUBLIC", false);
const APACHE_EXPORTER = env.bool("APACHE_EXPORTER", false);
const APACHE_EXPORTER_PORT = env.get("APACHE_EXPORTER_PORT", "9117");

const IS_SECURITY_BASELINE = env.bool("IS_SECURITY_BASELINE", false);
const IS_HIDE_SERVER_INFO = env.bool("IS_HIDE_SERVER_INFO", IS_SECURITY_BASELINE);
const IS_DISABLE_DIRLIST = env.bool("IS_DISABLE_DIRLIST", IS_SECURITY_BASELINE);
const IS_DISABLE_TRACE = env.bool("IS_DISABLE_TRACE", IS_SECURITY_BASELINE);
const IS_SECURITY_HEADERS = env.bool("IS_SECURITY_HEADERS", IS_SECURITY_BASELINE);
const IS_SLOWLORIS_PROTECT = env.bool("IS_SLOWLORIS_PROTECT", IS_SECURITY_BASELINE);
const IS_HSTS = env.bool("IS_HSTS", false);
const APACHE_REQTIMEOUT = env.get("APACHE_REQTIMEOUT", "");
const APACHE_RATE_LIMIT = env.get("APACHE_RATE_LIMIT", "");
const APACHE_MAX_KEEPALIVE_REQUESTS = env.get("APACHE_MAX_KEEPALIVE_REQUESTS", "");
const TRUSTED_PROXY_IPS = env.get("TRUSTED_PROXY_IPS", "");

const IS_COMPRESSION = env.bool("IS_COMPRESSION", false);
const IS_EXPIRES_CACHING = env.bool("IS_EXPIRES_CACHING", false);
const APACHE_BROTLI = env.bool("APACHE_BROTLI", false);
const APACHE_BROTLI_QUALITY = env.get("APACHE_BROTLI_QUALITY", "5");
const APACHE_COMPRESS_TYPES = env.get("APACHE_COMPRESS_TYPES", "");
const APACHE_EXPIRES_ASSETS = env.get("APACHE_EXPIRES_ASSETS", "");
const APACHE_EXPIRES_HTML = env.get("APACHE_EXPIRES_HTML", "");

// ---------------------------------------------------------------------------
// Health, readiness & debugging
// ---------------------------------------------------------------------------
const HEALTHCHECK_PATH = env.get("HEALTHCHECK_PATH", "");
const APACHE_READY_MAX_ATTEMPTS = env.int("APACHE_READY_MAX_ATTEMPTS", 30);
const APACHE_READY_ATTEMPT_INTERVAL = env.int("APACHE_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  APACHE_LOG_DIR,
  APACHE_USER,
  APACHE_GROUP,
  APACHE_ROOT,
  APACHE_BIN,
  APACHE_CONF,
  APACHE_MPM_CONF,
  APACHE_STATUS_CONF,
  APACHE_SECURITY_CONF,
  APACHE_PERFORMANCE_CONF,
  APACHE_SITES_ENABLED,
  APACHE_DOCUMENT_ROOT,
  APACHE_SERVER_NAME,
  APACHE_ALLOW_OVERRIDE,
  APACHE_DIRECTORY_INDEX,
  APACHE_PORT,
  APACHE_RUN_USER,
  APACHE_RUN_GROUP,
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
  APACHE_MPM,
  APACHE_LOW_MEMORY_MODE,
  APACHE_INCLUDE_CONFIG_MPM,
  APACHE_CUSTOM_MPM,
  APACHE_MPM_PREFORK_START_SERVERS,
  APACHE_MPM_PREFORK_MIN_SPARE_SERVERS,
  APACHE_MPM_PREFORK_MAX_SPARE_SERVERS,
  APACHE_MPM_PREFORK_MAX_REQUEST_WORKERS,
  APACHE_MPM_PREFORK_MAX_REQUESTS_PER_CHILD,
  APACHE_STATUS,
  APACHE_STATUS_PUBLIC,
  APACHE_EXPORTER,
  APACHE_EXPORTER_PORT,
  IS_SECURITY_BASELINE,
  IS_HIDE_SERVER_INFO,
  IS_DISABLE_DIRLIST,
  IS_DISABLE_TRACE,
  IS_SECURITY_HEADERS,
  IS_SLOWLORIS_PROTECT,
  IS_HSTS,
  APACHE_REQTIMEOUT,
  APACHE_RATE_LIMIT,
  APACHE_MAX_KEEPALIVE_REQUESTS,
  TRUSTED_PROXY_IPS,
  IS_COMPRESSION,
  IS_EXPIRES_CACHING,
  APACHE_BROTLI,
  APACHE_BROTLI_QUALITY,
  APACHE_COMPRESS_TYPES,
  APACHE_EXPIRES_ASSETS,
  APACHE_EXPIRES_HTML,
  HEALTHCHECK_PATH,
  APACHE_READY_MAX_ATTEMPTS,
  APACHE_READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
