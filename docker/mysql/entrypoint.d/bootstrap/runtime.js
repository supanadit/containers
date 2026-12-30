// runtime.js — MySQL runtime supervisor.
// Backups are intentionally NOT orchestrated here: standard tools
// (xtrabackup, mysqldump, mysqlbinlog) stay in the image for operators or
// external tooling to invoke directly.
const { chain } = require("ezx");
const { mysqlFiles } = require("./config");
const {
	MYSQL_LOG_DIR,
	MYSQL_SOCKET,
	MYSQL_PID_FILE,
	MYSQL_CONFIG_FILE,
	MYSQL_ROOT_PASSWORD,
	MYSQL_READY_MAX_ATTEMPTS,
	MYSQL_READY_ATTEMPT_INTERVAL,
} = require("./env");

function buildPingArgs() {
	const args = ["mysqladmin", "--socket=" + MYSQL_SOCKET, "-u", "root"];
	if (MYSQL_ROOT_PASSWORD) args.push("-p" + MYSQL_ROOT_PASSWORD);
	args.push("ping");
	return args;
}

function buildNodes() {
	return [
		{
			name: "mysql",
			process: {
				binaryPath: "mysqld",
				arguments: [
					"--defaults-file=" + MYSQL_CONFIG_FILE,
					"--socket=" + MYSQL_SOCKET,
					"--pid-file=" + MYSQL_PID_FILE,
					"--user=mysql",
				],
				user: "mysql",
				group: "mysql",
				log: {
					stdout: "file",
					stderr: "file",
					filePath: MYSQL_LOG_DIR + "/mysql.log",
					maxBytes: 50 * 1024 * 1024,
					maxBackups: 5,
				},
			},
			readiness: {
				type: "exec",
				exec: buildPingArgs(),
				interval: parseInt(MYSQL_READY_ATTEMPT_INTERVAL, 10) * 1e9,
				timeout: 5e9,
				maxAttempts: parseInt(MYSQL_READY_MAX_ATTEMPTS, 10),
			},
			files: mysqlFiles(),
			forwardSignals: ["SIGTERM", "SIGINT", "SIGHUP"],
			shutdown: { timeout: -1, forceKill: false },
			restart: { mode: "on-failure", maxRetries: 3 },
		},
	];
}

function startDatabase() {
	chain.run({ nodes: buildNodes() });
}

function startSleep() {
	chain.run({
		nodes: [
			{
				name: "sleep",
				process: {},
				restart: { mode: "always", backoff: 1000 * 1e6 },
			},
		],
	});
}

module.exports = { startDatabase, startSleep, buildPingArgs, buildNodes };
