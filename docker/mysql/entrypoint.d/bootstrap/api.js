// api.js — operator-facing API routes + composite health checks for MySQL.
const { api, probe } = require("ezx");
const {
	MYSQL_DATA_DIR,
	MYSQL_ROOT_PASSWORD,
	MYSQL_SOCKET,
} = require("./env");

function checkMySQL() {
	const args = ["mysqladmin", "--socket=" + MYSQL_SOCKET, "-u", "root"];
	if (MYSQL_ROOT_PASSWORD) args.push("-p" + MYSQL_ROOT_PASSWORD);
	args.push("ping");
	return probe.exec(...args);
}

function checkDisk() {
	return probe.disk(MYSQL_DATA_DIR, 10, 100);
}

function checkProcess() {
	return probe.process("mysqld") && probe.zombies() === 0;
}

function handleHealth() {
	const checks = {
		mysql: checkMySQL(),
		disk: checkDisk(),
		process: checkProcess(),
	};
	return { healthy: checks.mysql, checks };
}

function registerOpsRoutes() {
	api.get("/health/comprehensive", () => handleHealth());
}

module.exports = { registerOpsRoutes, handleHealth, checkMySQL, checkDisk, checkProcess };
