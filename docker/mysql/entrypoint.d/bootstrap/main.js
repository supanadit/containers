// main.js — ezx bootstrap entrypoint for the MySQL container.
//
// ezx stays PID 1 and supervises every node; it never exec's away.
// Run:
//   ezx bootstrap /opt/container/entrypoint.d/bootstrap/main.js
const { fs, log } = require("ezx");
const { SLEEP_MODE } = require("./env");
const { initdb } = require("./database");
const { startSleep, startDatabase } = require("./runtime");
const { validateEnvironment, validateDependencies } = require("./validation");
const { registerOpsRoutes } = require("./api");
const { setupDirectories } = require("./directories");

function main() {
	fs.umask(0o027);

	if (!validateEnvironment()) {
		throw new Error("Environment validation failed");
	}
	if (!validateDependencies()) {
		throw new Error("Dependency validation failed");
	}

	setupDirectories();
	initdb();

	if (SLEEP_MODE) {
		log.info("Sleep mode");
		startSleep();
		return;
	}

	registerOpsRoutes();
	startDatabase();
	log.info("Entrypoint complete");
}

main();
