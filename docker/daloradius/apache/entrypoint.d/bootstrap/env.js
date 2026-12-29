// env.js — daloRADIUS environment configuration (single source of truth).
const { env } = require("ezx");

// ---------------------------------------------------------------------------
// Directories (volume-normalized under /opt/containers/<category>)
// ---------------------------------------------------------------------------
const DATA_DIR = env.get("DALORADIUS_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("DALORADIUS_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("DALORADIUS_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("DALORADIUS_RUN_DIR", "/opt/containers/run");

// ---------------------------------------------------------------------------
// Identity & application paths
// ---------------------------------------------------------------------------
const DALORADIUS_USER = env.get("DALORADIUS_USER", "www-data");
const DALORADIUS_GROUP = env.get("DALORADIUS_GROUP", "www-data");
const DALORADIUS_ROOT = env.get("DALORADIUS_ROOT", "/var/www/daloradius");
const APACHE_ROOT = env.get("APACHE_ROOT", "/usr/local/apache2");
const APACHE_BIN = env.get("APACHE_BIN", APACHE_ROOT + "/bin/httpd");
const APACHE_CONF = env.get("APACHE_CONF", APACHE_ROOT + "/conf/httpd.conf");
const APACHE_SITES_ENABLED = APACHE_ROOT + "/conf/sites-enabled";
const APACHE_LOG_DIR = LOG_DIR + "/apache";
const APACHE_RUN_USER = env.get("APACHE_RUN_USER", "www-data");
const APACHE_RUN_GROUP = env.get("APACHE_RUN_GROUP", "www-data");
const PHP_INI = env.get("PHP_INI", "/usr/local/lib/php.ini");
const DALORADIUS_LOG_FILE = env.get("DALORADIUS_LOG_FILE", LOG_DIR + "/daloradius.log");
const PERSISTED_CONFIG = CONFIG_DIR + "/daloradius.conf.php";
const DB_INIT_MARKER = DATA_DIR + "/.db_init_done";

// ---------------------------------------------------------------------------
// Portal ports
// ---------------------------------------------------------------------------
const DALORADIUS_USERS_PORT = env.get("DALORADIUS_USERS_PORT", "3080");
const DALORADIUS_OPERATORS_PORT = env.get("DALORADIUS_OPERATORS_PORT", "4080");
const FREERADIUS_VERSION = env.get("FREERADIUS_VERSION", "3");

// ---------------------------------------------------------------------------
// Database (accepts MYSQL_* legacy aliases and DB_* names)
// ---------------------------------------------------------------------------
const DB_HOST = env.get("MYSQL_HOST", env.get("DB_HOST", ""));
const DB_PORT = env.get("MYSQL_PORT", env.get("DB_PORT", "3306"));
const DB_USER = env.get("MYSQL_USER", env.get("DB_USER", "root"));
const DB_PASS = env.get(
  "MYSQL_PASSWORD",
  env.get("MYSQL_ROOT_PASSWORD", env.get("DB_PASS", "")),
);
const DB_NAME = env.get("MYSQL_DATABASE", env.get("DB_NAME", "radius"));
const DB_INIT_SCHEMA = env.bool("DB_INIT_SCHEMA", true);
const DB_WAIT_ATTEMPTS = env.int("DB_WAIT_ATTEMPTS", 30);
const DB_WAIT_INTERVAL = env.int("DB_WAIT_INTERVAL", 2);

// ---------------------------------------------------------------------------
// PHP limits
// ---------------------------------------------------------------------------
const PHP_MEMORY_LIMIT = env.get("PHP_MEMORY_LIMIT", "");
const PHP_UPLOAD_MAX_FILESIZE = env.get("PHP_UPLOAD_MAX_FILESIZE", "");
const PHP_POST_MAX_SIZE = env.get("PHP_POST_MAX_SIZE", "");
const PHP_MAX_EXECUTION_TIME = env.get("PHP_MAX_EXECUTION_TIME", "");
const PHP_MAX_INPUT_TIME = env.get("PHP_MAX_INPUT_TIME", "");
const PHP_OPCACHE_ENABLE = env.bool("PHP_OPCACHE_ENABLE", true);
const PHP_OPCACHE_MEMORY = env.get("PHP_OPCACHE_MEMORY", "");
const PHP_OPCACHE_MAX_ACCELERATED_FILES = env.get("PHP_OPCACHE_MAX_ACCELERATED_FILES", "");

// ---------------------------------------------------------------------------
// Readiness & debugging
// ---------------------------------------------------------------------------
const APACHE_READY_MAX_ATTEMPTS = env.int("APACHE_READY_MAX_ATTEMPTS", 30);
const APACHE_READY_ATTEMPT_INTERVAL = env.int("APACHE_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  DALORADIUS_USER,
  DALORADIUS_GROUP,
  DALORADIUS_ROOT,
  APACHE_ROOT,
  APACHE_BIN,
  APACHE_CONF,
  APACHE_SITES_ENABLED,
  APACHE_LOG_DIR,
  APACHE_RUN_USER,
  APACHE_RUN_GROUP,
  PHP_INI,
  DALORADIUS_LOG_FILE,
  PERSISTED_CONFIG,
  DB_INIT_MARKER,
  DALORADIUS_USERS_PORT,
  DALORADIUS_OPERATORS_PORT,
  FREERADIUS_VERSION,
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASS,
  DB_NAME,
  DB_INIT_SCHEMA,
  DB_WAIT_ATTEMPTS,
  DB_WAIT_INTERVAL,
  PHP_MEMORY_LIMIT,
  PHP_UPLOAD_MAX_FILESIZE,
  PHP_POST_MAX_SIZE,
  PHP_MAX_EXECUTION_TIME,
  PHP_MAX_INPUT_TIME,
  PHP_OPCACHE_ENABLE,
  PHP_OPCACHE_MEMORY,
  PHP_OPCACHE_MAX_ACCELERATED_FILES,
  APACHE_READY_MAX_ATTEMPTS,
  APACHE_READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
