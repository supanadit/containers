// database.js — initialize MySQL data directory and run first-boot bootstrap SQL.
const { fs, process, log } = require("ezx");
const {
	MYSQL_DATA_DIR,
	MYSQL_RUN_DIR,
	MYSQL_ROOT_PASSWORD,
	MYSQL_DATABASE,
	MYSQL_USER,
	MYSQL_PASSWORD,
	MYSQL_ALLOW_EMPTY_PASSWORD,
	MYSQL_SOCKET,
	MYSQL_TZDATA_SQL,
} = require("./env");

const MYSQL_OS_USER = "mysql";
const MYSQL_OS_GROUP = "mysql";

function runAsMysql(argv, name) {
	return process.run({
		name: name || "mysql-cmd",
		process: {
			binaryPath: argv[0],
			arguments: argv.slice(1),
			user: MYSQL_OS_USER,
			group: MYSQL_OS_GROUP,
		},
	});
}

function dataDirInitialized() {
	return fs.exists(MYSQL_DATA_DIR + "/mysql");
}

function sqlEscape(value) {
	return String(value).replace(/'/g, "''");
}

function backtickEscape(value) {
	return String(value).replace(/`/g, "``");
}

function buildBootstrapSql() {
	const lines = [];
	const rootPass = MYSQL_ROOT_PASSWORD
		? sqlEscape(MYSQL_ROOT_PASSWORD)
		: (MYSQL_ALLOW_EMPTY_PASSWORD === "yes" ? "" : null);

	if (rootPass !== null) {
		for (const host of ["localhost", "127.0.0.1", "::1", "%"]) {
			lines.push(`CREATE USER IF NOT EXISTS 'root'@'${host}' IDENTIFIED BY '${rootPass}';`);
			lines.push(`ALTER USER 'root'@'${host}' IDENTIFIED BY '${rootPass}';`);
			lines.push(`GRANT ALL PRIVILEGES ON *.* TO 'root'@'${host}' WITH GRANT OPTION;`);
		}
	} else {
		log.warn("No root password set and empty passwords not allowed; leaving root accounts unchanged");
	}

	if (MYSQL_DATABASE) {
		lines.push(`CREATE DATABASE IF NOT EXISTS \`${backtickEscape(MYSQL_DATABASE)}\`;`);
	}

	if (MYSQL_USER && MYSQL_PASSWORD) {
		lines.push(
			`CREATE USER IF NOT EXISTS '${sqlEscape(MYSQL_USER)}'@'%' IDENTIFIED BY '${sqlEscape(MYSQL_PASSWORD)}';`,
		);
		if (MYSQL_DATABASE) {
			lines.push(
				`GRANT ALL PRIVILEGES ON \`${backtickEscape(MYSQL_DATABASE)}\`.* TO '${sqlEscape(MYSQL_USER)}'@'%';`,
			);
		}
	}

	lines.push("FLUSH PRIVILEGES;");
	return lines.join("\n");
}

function waitForSocket(maxAttempts, intervalSec) {
	for (let i = 0; i < maxAttempts; i++) {
		if (fs.exists(MYSQL_SOCKET)) return true;
		process.sleep(intervalSec * 1e9);
	}
	return fs.exists(MYSQL_SOCKET);
}

function runBootstrapSql(sql) {
	fs.ensureDir(MYSQL_RUN_DIR, { mode: 0o755 });
	fs.chown(MYSQL_RUN_DIR, MYSQL_OS_USER + ":" + MYSQL_OS_GROUP);

	const server = process.spawn({
		name: "mysql-bootstrap",
		process: {
			binaryPath: "mysqld",
			arguments: [
				"--user=mysql",
				"--datadir=" + MYSQL_DATA_DIR,
				"--skip-networking",
				"--socket=" + MYSQL_SOCKET,
				"--pid-file=" + MYSQL_RUN_DIR + "/mysqld-bootstrap.pid",
			],
			user: MYSQL_OS_USER,
			group: MYSQL_OS_GROUP,
		},
	});
	server.start([]);

	try {
		if (!waitForSocket(30, 1)) {
			throw new Error("MySQL bootstrap server did not create socket at " + MYSQL_SOCKET);
		}

		if (fs.exists(MYSQL_TZDATA_SQL)) {
			const tzCode = process.run({
				process: {
					binaryPath: "mysql",
					arguments: ["--socket=" + MYSQL_SOCKET, "-u", "root", "mysql", "-e", "source " + MYSQL_TZDATA_SQL],
				},
			});
			if (tzCode !== 0) throw new Error("Failed to load timezone tables (code=" + tzCode + ")");
		}

		const sqlFile = fs.tempFile("/tmp", "mysql-init");
		try {
			fs.write(sqlFile, sql, { mode: 0o600 });
			const code = process.run({
				process: {
					binaryPath: "mysql",
					arguments: ["--socket=" + MYSQL_SOCKET, "-u", "root", "-e", "source " + sqlFile],
				},
			});
			if (code !== 0) throw new Error("Failed to run bootstrap SQL (code=" + code + ")");
		} finally {
			fs.remove(sqlFile);
		}
	} finally {
		try {
			server.signal("SIGTERM");
			server.wait();
		} catch { /* already stopped */ }
		try { fs.remove(MYSQL_SOCKET); } catch { /* already removed */ }
	}
}

function initdb() {
	if (!dataDirInitialized()) {
		log.info("Initializing MySQL data directory at " + MYSQL_DATA_DIR);
		fs.ensureDir(MYSQL_DATA_DIR, { mode: 0o750 });
		fs.chownRecursive(MYSQL_DATA_DIR, MYSQL_OS_USER + ":" + MYSQL_OS_GROUP);

		const code = runAsMysql(
			["mysqld", "--initialize-insecure", "--user=mysql", "--datadir=" + MYSQL_DATA_DIR],
			"mysqld-initialize",
		);
		if (code !== 0) throw new Error("mysqld --initialize-insecure failed (code=" + code + ")");
		log.info("Database initialized successfully");

		log.info("Setting up initial database configuration");
		runBootstrapSql(buildBootstrapSql());
		log.info("Initial database setup completed");
	} else {
		log.info("Database already initialized, skipping initialization");
	}
}

module.exports = {
	initdb,
	dataDirInitialized,
	buildBootstrapSql,
	runBootstrapSql,
};
