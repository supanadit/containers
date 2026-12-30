// config.js — declarative config generation for the MySQL container.
const { env, config } = require("ezx");
const {
	MYSQL_DATA_DIR,
	MYSQL_LOG_DIR,
	MYSQL_TIMEZONE,
	MYSQL_PORT,
	MYSQL_BIND_ADDRESS,
	MYSQL_WAIT_TIMEOUT,
	MYSQL_MAX_CONNECTIONS,
	MYSQL_MAX_ALLOWED_PACKET,
	MYSQL_KEY_BUFFER_SIZE,
	MYSQL_CHARACTER_SET_SERVER,
	MYSQL_COLLATION_SERVER,
	MYSQL_SLOW_QUERY_LOG,
	MYSQL_LONG_QUERY_TIME,
	MYSQL_LOG_BIN,
	MYSQL_BINLOG_EXPIRE_LOGS_SECONDS,
	MYSQL_INNODB_BUFFER_POOL_SIZE,
	MYSQL_INNODB_REDO_LOG_CAPACITY,
	MYSQL_INNODB_FLUSH_METHOD,
	MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT,
	MYSQL_INNODB_FILE_PER_TABLE,
	MYSQL_SSL_ENABLE,
	MYSQL_SSL_CERT_DIR,
	MYSQL_CONFIG_FILE,
} = require("./env");

function mysqlConfig() {
	const b = config.builder({ separator: "=", valueFormat: "none" });
	const mysqld = b.section("mysqld");

	mysqld.set("datadir", MYSQL_DATA_DIR);
	mysqld.set("skip-name-resolve", "1");

	// Logging
	mysqld.set("log_error", MYSQL_LOG_DIR + "/error.log");
	mysqld.set("slow_query_log", MYSQL_SLOW_QUERY_LOG);
	mysqld.set("slow_query_log_file", MYSQL_LOG_DIR + "/slow-query.log");
	mysqld.set("long_query_time", MYSQL_LONG_QUERY_TIME);

	// Character set
	mysqld.set("character_set_server", MYSQL_CHARACTER_SET_SERVER);
	mysqld.set("collation_server", MYSQL_COLLATION_SERVER);

	// Connections
	mysqld.set("port", MYSQL_PORT);
	mysqld.set("bind-address", MYSQL_BIND_ADDRESS);
	mysqld.set("wait_timeout", MYSQL_WAIT_TIMEOUT);
	mysqld.set("max_connections", MYSQL_MAX_CONNECTIONS);
	mysqld.set("max_connect_errors", "100000");
	mysqld.set("max_allowed_packet", MYSQL_MAX_ALLOWED_PACKET);

	// InnoDB (MySQL 8.4 uses innodb_redo_log_capacity instead of innodb_log_file_size)
	mysqld.set("key_buffer_size", MYSQL_KEY_BUFFER_SIZE);
	mysqld.set("innodb_buffer_pool_size", MYSQL_INNODB_BUFFER_POOL_SIZE);
	mysqld.set("innodb_redo_log_capacity", MYSQL_INNODB_REDO_LOG_CAPACITY);
	mysqld.set("innodb_flush_log_at_trx_commit", MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT);
	mysqld.set("innodb_flush_method", MYSQL_INNODB_FLUSH_METHOD);
	mysqld.set("innodb_file_per_table", MYSQL_INNODB_FILE_PER_TABLE);
	mysqld.set("innodb_io_capacity", "2000");
	mysqld.set("innodb_io_capacity_max", "4000");
	mysqld.set("innodb_read_io_threads", "8");
	mysqld.set("innodb_write_io_threads", "8");

	// Binlog
	if (MYSQL_LOG_BIN && MYSQL_LOG_BIN !== "0") {
		mysqld.set("log_bin", MYSQL_LOG_DIR + "/mysql-bin");
		mysqld.set("binlog_format", "ROW");
		mysqld.set("sync_binlog", "1");
		mysqld.set("binlog_expire_logs_seconds", MYSQL_BINLOG_EXPIRE_LOGS_SECONDS);
	}

	// TLS
	if (MYSQL_SSL_ENABLE) {
		mysqld.set("ssl_cert", MYSQL_SSL_CERT_DIR + "/server.crt");
		mysqld.set("ssl_key", MYSQL_SSL_CERT_DIR + "/server.key");
		mysqld.set("ssl_ca", MYSQL_SSL_CERT_DIR + "/ca.crt");
		mysqld.set("require_secure_transport", "ON");
	}

	// Timezone & temp tables
	mysqld.set("default_time_zone", MYSQL_TIMEZONE);
	mysqld.set("tmpdir", "/tmp");
	mysqld.set("max_heap_table_size", "256M");
	mysqld.set("tmp_table_size", "256M");

	// Generic MYSQL_CONFIG_* overrides win over defaults.
	for (const [k, v] of Object.entries(env.all()).sort(([a], [b]) => a.localeCompare(b))) {
		if (!/^MYSQL_CONFIG_(.+)$/.test(k)) continue;
		if (!v || String(v) === "") continue;
		const key = k.replace(/^MYSQL_CONFIG_/, "").toLowerCase();
		mysqld.set(key, String(v));
	}

	b.section("client").set("default-character-set", "utf8mb4");
	b.section("mysql").set("default-character-set", "utf8mb4");

	return b.build();
}

function mysqlFiles() {
	return [
		{
			path: MYSQL_CONFIG_FILE,
			permission: 0o644,
			owner: "mysql:mysql",
			operations: [{ type: "replace", value: mysqlConfig() }],
		},
	];
}

module.exports = { mysqlConfig, mysqlFiles };
