// main.js — ezx bootstrap entrypoint for the FreeRADIUS container.
const { fs, log } = require("ezx");
const { SLEEP_MODE } = require("./env");
const { validateEnvironment } = require("./validation");
const { setupDirectories } = require("./directories");
const { provisionConfig } = require("./config");
const { initializeDatabase } = require("./database");
const { registerOpsRoutes } = require("./api");
const { startFreeRadius, startSleep } = require("./runtime");

function main() {
  fs.umask(0o027);

  if (!validateEnvironment()) {
    throw new Error("Environment validation failed");
  }

  setupDirectories();
  provisionConfig();

  if (SLEEP_MODE) {
    log.info("Sleep mode");
    startSleep();
    return;
  }

  initializeDatabase();

  // Register operator routes before chain.run (which blocks).
  try {
    registerOpsRoutes();
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  startFreeRadius();
  log.info("Entrypoint complete");
}

main();
