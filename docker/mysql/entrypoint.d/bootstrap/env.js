// env.js — MySQL environment configuration (single source of truth).
const { env } = require("ezx");

// ---------------------------------------------------------------------------
// Directories (volume-normalized under /opt/containers/<category>)
// ---------------------------------------------------------------------------
const MYSQL_DATA_DIR = env.get("MYSQL_DATA_DIR", "/opt/containers/data");
const MYSQL_LOG_DIR = env.get("MYSQL_LOG_DIR", "/opt/containers/logs");
const MYSQL_RUN_DIR = env.get("MYSQL_RUN_DIR", "/opt/containers/run");
const MYSQL_CONFIG_DIR = env.get("MYSQL_CONFIG_DIR", "/opt/containers/config");
const MYSQL_BACKUP_DIR = env.get("MYSQL_BACKUP_DIR", "/opt/containers/backup");

// ---------------------------------------------------------------------------
// Core settings
// ---------------------------------------------------------------------------
const MYSQL_ROOT_PASSWORD = env.get("MYSQL_ROOT_PASSWORD", "");
const MYSQL_DATABASE = env.get("MYSQL_DATABASE", "");
const MYSQL_USER = env.get("MYSQL_USER", "");
const MYSQL_PASSWORD = env.get("MYSQL_PASSWORD", "");
const MYSQL_ALLOW_EMPTY_PASSWORD = env.get("MYSQL_ALLOW_EMPTY_PASSWORD", "no");
const MYSQL_PORT = env.get("MYSQL_PORT", "3306");
const MYSQL_BIND_ADDRESS = env.get("MYSQL_BIND_ADDRESS", "0.0.0.0");
const MYSQL_WAIT_TIMEOUT = env.get("MYSQL_WAIT_TIMEOUT", "300");
const MYSQL_MAX_CONNECTIONS = env.get("MYSQL_MAX_CONNECTIONS", "151");
const MYSQL_MAX_ALLOWED_PACKET = env.get("MYSQL_MAX_ALLOWED_PACKET", "256M");
const MYSQL_KEY_BUFFER_SIZE = env.get("MYSQL_KEY_BUFFER_SIZE", "16M");

const MYSQL_INNODB_BUFFER_POOL_SIZE = env.get("MYSQL_INNODB_BUFFER_POOL_SIZE", "256M");
const MYSQL_INNODB_REDO_LOG_CAPACITY = env.get("MYSQL_INNODB_REDO_LOG_CAPACITY", "128M");
const MYSQL_INNODB_FLUSH_METHOD = env.get("MYSQL_INNODB_FLUSH_METHOD", "O_DIRECT");
const MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT = env.get("MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT", "1");
const MYSQL_INNODB_FILE_PER_TABLE = env.get("MYSQL_INNODB_FILE_PER_TABLE", "1");

const MYSQL_LOG_BIN = env.get("MYSQL_LOG_BIN", "1");
const MYSQL_BINLOG_EXPIRE_LOGS_SECONDS = env.get("MYSQL_BINLOG_EXPIRE_LOGS_SECONDS", "604800");
const MYSQL_SLOW_QUERY_LOG = env.get("MYSQL_SLOW_QUERY_LOG", "1");
const MYSQL_LONG_QUERY_TIME = env.get("MYSQL_LONG_QUERY_TIME", "2");
const MYSQL_CHARACTER_SET_SERVER = env.get("MYSQL_CHARACTER_SET_SERVER", "utf8mb4");
const MYSQL_COLLATION_SERVER = env.get("MYSQL_COLLATION_SERVER", "utf8mb4_0900_ai_ci");
const MYSQL_TIMEZONE = env.get("MYSQL_TIMEZONE", "SYSTEM");

// ---------------------------------------------------------------------------
// TLS
// ---------------------------------------------------------------------------
const MYSQL_SSL_ENABLE = env.bool("MYSQL_SSL_ENABLE", false);
const MYSQL_SSL_CERT_DIR = env.get("MYSQL_SSL_CERT_DIR", MYSQL_CONFIG_DIR + "/ssl");

// ---------------------------------------------------------------------------
// Testing / debugging
// ---------------------------------------------------------------------------
const SLEEP_MODE = env.bool("SLEEP_MODE", false);

// ---------------------------------------------------------------------------
// Derived paths
// ---------------------------------------------------------------------------
const MYSQL_SOCKET = MYSQL_RUN_DIR + "/mysqld.sock";
const MYSQL_PID_FILE = MYSQL_RUN_DIR + "/mysqld.pid";
const MYSQL_CONFIG_FILE = MYSQL_CONFIG_DIR + "/my.cnf";
const MYSQL_TZDATA_SQL = env.get("MYSQL_TZDATA_SQL", "/opt/container/mysql-tzdata.sql");

// ---------------------------------------------------------------------------
// Readiness probe
// ---------------------------------------------------------------------------
const MYSQL_READY_MAX_ATTEMPTS = env.get("MYSQL_READY_MAX_ATTEMPTS", "30");
const MYSQL_READY_ATTEMPT_INTERVAL = env.get("MYSQL_READY_ATTEMPT_INTERVAL", "1");

module.exports = {
	MYSQL_DATA_DIR,
	MYSQL_LOG_DIR,
	MYSQL_RUN_DIR,
	MYSQL_CONFIG_DIR,
	MYSQL_BACKUP_DIR,
	MYSQL_ROOT_PASSWORD,
	MYSQL_DATABASE,
	MYSQL_USER,
	MYSQL_PASSWORD,
	MYSQL_ALLOW_EMPTY_PASSWORD,
	MYSQL_PORT,
	MYSQL_BIND_ADDRESS,
	MYSQL_WAIT_TIMEOUT,
	MYSQL_MAX_CONNECTIONS,
	MYSQL_MAX_ALLOWED_PACKET,
	MYSQL_KEY_BUFFER_SIZE,
	MYSQL_INNODB_BUFFER_POOL_SIZE,
	MYSQL_INNODB_REDO_LOG_CAPACITY,
	MYSQL_INNODB_FLUSH_METHOD,
	MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT,
	MYSQL_INNODB_FILE_PER_TABLE,
	MYSQL_LOG_BIN,
	MYSQL_BINLOG_EXPIRE_LOGS_SECONDS,
	MYSQL_SLOW_QUERY_LOG,
	MYSQL_LONG_QUERY_TIME,
	MYSQL_CHARACTER_SET_SERVER,
	MYSQL_COLLATION_SERVER,
	MYSQL_TIMEZONE,
	MYSQL_SSL_ENABLE,
	MYSQL_SSL_CERT_DIR,
	SLEEP_MODE,
	MYSQL_SOCKET,
	MYSQL_PID_FILE,
	MYSQL_CONFIG_FILE,
	MYSQL_TZDATA_SQL,
	MYSQL_READY_MAX_ATTEMPTS,
	MYSQL_READY_ATTEMPT_INTERVAL,
};
