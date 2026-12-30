// validation.js — validate MySQL environment and required binaries.
const { env, log, fs } = require("ezx");

function validateMemoryValue(value) {
	return /^[0-9]+(K|M|G|T|KB|MB|GB|TB)?$/i.test(String(value || ""));
}

function validateEnvironment() {
	let failed = false;
	const fail = (msg) => {
		log.error(msg);
		failed = true;
	};

	const logLevel = env.get("LOG_LEVEL", "INFO").toUpperCase();
	if (!["DEBUG", "INFO", "WARN", "ERROR"].includes(logLevel)) {
		fail(`Invalid LOG_LEVEL: ${env.get("LOG_LEVEL")} (must be DEBUG, INFO, WARN, or ERROR)`);
	}

	const sleepMode = env.get("SLEEP_MODE", "false");
	if (!["true", "false"].includes(sleepMode.toLowerCase())) {
		fail(`Invalid SLEEP_MODE: ${sleepMode} (must be true or false)`);
	}

	const allowEmpty = env.get("MYSQL_ALLOW_EMPTY_PASSWORD", "no");
	if (!["yes", "no", "true", "false", "1", "0"].includes(allowEmpty.toLowerCase())) {
		fail(`Invalid MYSQL_ALLOW_EMPTY_PASSWORD: ${allowEmpty} (must be yes|no)`);
	}

	const port = env.get("MYSQL_PORT", "3306");
	if (!/^[0-9]+$/.test(port) || env.int("MYSQL_PORT", 3306) <= 0 || env.int("MYSQL_PORT", 3306) > 65535) {
		fail(`Invalid MYSQL_PORT: ${port} (must be a valid port 1-65535)`);
	}

	const maxConn = env.get("MYSQL_MAX_CONNECTIONS");
	if (maxConn && (!/^[0-9]+$/.test(maxConn) || env.int("MYSQL_MAX_CONNECTIONS", 0) <= 0)) {
		fail(`Invalid MYSQL_MAX_CONNECTIONS: ${maxConn} (must be a positive integer)`);
	}

	for (const v of ["MYSQL_INNODB_BUFFER_POOL_SIZE", "MYSQL_INNODB_REDO_LOG_CAPACITY"]) {
		const val = env.get(v);
		if (val && !validateMemoryValue(val)) {
			fail(`Invalid ${v}: ${val}`);
		}
	}

	const flushLog = env.get("MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT", "1");
	if (!["0", "1", "2"].includes(flushLog)) {
		fail(`Invalid MYSQL_INNODB_FLUSH_LOG_AT_TRX_COMMIT: ${flushLog} (must be 0, 1, or 2)`);
	}

	return !failed;
}

function validateDependencies() {
	let failed = false;
	const fail = (msg) => {
		log.error(msg);
		failed = true;
	};

	for (const cmd of ["mysqld", "mysql", "mysqladmin"]) {
		if (!fs.which(cmd)) fail(`Required command not found: ${cmd}`);
	}

	return !failed;
}

module.exports = {
	validateEnvironment,
	validateDependencies,
	validateMemoryValue,
};
