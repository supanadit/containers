// env.js — FreeRADIUS environment configuration (single source of truth).
//
// All boolean toggles go through env.bool() so string "false" never evaluates
// truthy in JavaScript.
const { env } = require("ezx");

// ---------------------------------------------------------------------------
// Directories (volume-normalized under /opt/containers/<category>)
// ---------------------------------------------------------------------------
const DATA_DIR = env.get("FREERADIUS_DATA_DIR", "/opt/containers/data");
const CONFIG_DIR = env.get("FREERADIUS_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("FREERADIUS_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("FREERADIUS_RUN_DIR", "/opt/containers/run");

// ---------------------------------------------------------------------------
// Application identity & paths
// ---------------------------------------------------------------------------
const RADIUS_USER = env.get("FREERADIUS_RUN_USER", "freerad");
const RADIUS_GROUP = env.get("FREERADIUS_RUN_GROUP", "freerad");
const RADIUS_PREFIX = env.get("FREERADIUS_PREFIX", "/usr/local/freeradius");
const RADIUSD_BIN = env.get("FREERADIUS_BIN", RADIUS_PREFIX + "/sbin/radiusd");
const RADTEST_BIN = env.get("RADTEST_BIN", RADIUS_PREFIX + "/bin/radtest");
const RADCLIENT_BIN = env.get("RADCLIENT_BIN", RADIUS_PREFIX + "/bin/radclient");
const RADDB_DEFAULTS_DIR = env.get("RADDB_DEFAULTS_DIR", "/opt/container/raddb-defaults");
const RADDB_DIR = CONFIG_DIR + "/raddb";
const CUSTOM_CONFIG_DIR = CONFIG_DIR + "/custom";
const RADACCT_DIR = LOG_DIR + "/radacct";

// ---------------------------------------------------------------------------
// Server network & tuning
// ---------------------------------------------------------------------------
const RADIUS_LISTEN_ADDR = env.get("RADIUS_LISTEN_ADDR", "*");
const RADIUS_AUTH_PORT = env.get("RADIUS_AUTH_PORT", "1812");
const RADIUS_ACCT_PORT = env.get("RADIUS_ACCT_PORT", "1813");
const RADIUS_STATUS_PORT = env.get("RADIUS_STATUS_PORT", "");
const RADIUS_STATUS_SECRET = env.get("RADIUS_STATUS_SECRET", "adminsecret");
const RADIUS_TIMEOUT = env.get("RADIUS_TIMEOUT", "30");
const RADIUS_MAX_REQUEST = env.get("RADIUS_MAX_REQUEST", "16384");
const RADIUS_MAX_ATTRIBUTES = env.get("RADIUS_MAX_ATTRIBUTES", "200");
const RADIUS_LOG_LEVEL = env.get("RADIUS_LOG_LEVEL", "info");
const RADIUS_DEBUG = env.bool("RADIUS_DEBUG", false);

// ---------------------------------------------------------------------------
// Clients & users
// ---------------------------------------------------------------------------
const RADIUS_DEFAULT_SECRET = env.get("RADIUS_DEFAULT_SECRET", "secret");
const RADIUS_CLIENTS = env.get("RADIUS_CLIENTS", "");
const RADIUS_CLIENT_NETWORK = env.get("RADIUS_CLIENT_NETWORK", "");
const RADIUS_AUTH_TYPE = env.get("RADIUS_AUTH_TYPE", "files").toLowerCase();
const FREERADIUS_USER_NAME = env.get("FREERADIUS_USER_NAME", "admin");
const FREERADIUS_USER_PASSWORD = env.get("FREERADIUS_USER_PASSWORD", "admin");
const RADIUS_USERS = env.get("RADIUS_USERS", "");

// ---------------------------------------------------------------------------
// Database backend (SQL module — mysql/mariadb or postgresql)
// ---------------------------------------------------------------------------
const DB_ENABLE = env.bool("DB_ENABLE", env.bool("DB_ENABLED", false));
const DB_TYPE = env.get("DB_TYPE", "mysql").toLowerCase();
const DB_HOST = env.get("DB_HOST", "");
const DB_PORT = env.get("DB_PORT", DB_TYPE === "postgresql" || DB_TYPE === "postgres" ? "5432" : "3306");
const DB_NAME = env.get("DB_NAME", "radius");
const DB_USER = env.get("DB_USER", "radius");
const DB_PASS = env.get("DB_PASS", "");
const DB_DIALECT = env.get(
  "DB_DIALECT",
  DB_TYPE === "postgresql" || DB_TYPE === "postgres" ? "postgresql" : "mysql",
);
const DB_POOL_MAX = env.get("DB_POOL_MAX", "20");
const DB_INIT_SCHEMA = env.bool("DB_INIT_SCHEMA", true);
const DB_WAIT_ATTEMPTS = env.int("DB_WAIT_ATTEMPTS", 30);
const DB_WAIT_INTERVAL = env.int("DB_WAIT_INTERVAL", 2);

// ---------------------------------------------------------------------------
// LDAP backend
// ---------------------------------------------------------------------------
const LDAP_ENABLE = env.bool("LDAP_ENABLE", false);
const LDAP_SERVER = env.get("LDAP_SERVER", "");
const LDAP_PORT = env.get("LDAP_PORT", "389");
const LDAP_IDENTITY = env.get("LDAP_IDENTITY", "");
const LDAP_PASSWORD = env.get("LDAP_PASSWORD", "");
const LDAP_BASE_DN = env.get("LDAP_BASE_DN", "");
const LDAP_USER_FILTER = env.get("LDAP_USER_FILTER", "(uid=%{%{Stripped-User-Name}:-%{User-Name}})");
const LDAP_GROUP_FILTER = env.get("LDAP_GROUP_FILTER", "(objectClass=posixGroup)");
const LDAP_GROUP_NAME_ATTR = env.get("LDAP_GROUP_NAME_ATTR", "cn");
const LDAP_GROUP_MEMBERSHIP_ATTR = env.get("LDAP_GROUP_MEMBERSHIP_ATTR", "memberUid");
const LDAP_START_TLS = env.bool("LDAP_START_TLS", false);

// ---------------------------------------------------------------------------
// Readiness & debugging
// ---------------------------------------------------------------------------
const RADIUS_READY_MAX_ATTEMPTS = env.int("RADIUS_READY_MAX_ATTEMPTS", 30);
const RADIUS_READY_ATTEMPT_INTERVAL = env.int("RADIUS_READY_ATTEMPT_INTERVAL", 1);
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

module.exports = {
  // directories
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  // identity & paths
  RADIUS_USER,
  RADIUS_GROUP,
  RADIUS_PREFIX,
  RADIUSD_BIN,
  RADTEST_BIN,
  RADCLIENT_BIN,
  RADDB_DEFAULTS_DIR,
  RADDB_DIR,
  CUSTOM_CONFIG_DIR,
  RADACCT_DIR,
  // network & tuning
  RADIUS_LISTEN_ADDR,
  RADIUS_AUTH_PORT,
  RADIUS_ACCT_PORT,
  RADIUS_STATUS_PORT,
  RADIUS_STATUS_SECRET,
  RADIUS_TIMEOUT,
  RADIUS_MAX_REQUEST,
  RADIUS_MAX_ATTRIBUTES,
  RADIUS_LOG_LEVEL,
  RADIUS_DEBUG,
  // clients & users
  RADIUS_DEFAULT_SECRET,
  RADIUS_CLIENTS,
  RADIUS_CLIENT_NETWORK,
  RADIUS_AUTH_TYPE,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
  RADIUS_USERS,
  // database
  DB_ENABLE,
  DB_TYPE,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASS,
  DB_DIALECT,
  DB_POOL_MAX,
  DB_INIT_SCHEMA,
  DB_WAIT_ATTEMPTS,
  DB_WAIT_INTERVAL,
  // ldap
  LDAP_ENABLE,
  LDAP_SERVER,
  LDAP_PORT,
  LDAP_IDENTITY,
  LDAP_PASSWORD,
  LDAP_BASE_DN,
  LDAP_USER_FILTER,
  LDAP_GROUP_FILTER,
  LDAP_GROUP_NAME_ATTR,
  LDAP_GROUP_MEMBERSHIP_ATTR,
  LDAP_START_TLS,
  // readiness & misc
  RADIUS_READY_MAX_ATTEMPTS,
  RADIUS_READY_ATTEMPT_INTERVAL,
  SLEEP_MODE,
};
