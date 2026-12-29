// main.js — ezx bootstrap entrypoint for the daloRADIUS (Apache + PHP) container.
const { fs, log } = require("ezx");
const { SLEEP_MODE } = require("./env");
const { validateEnvironment, detectLayout } = require("./validation");
const { setupDirectories } = require("./directories");
const { provisionDaloradiusConfig } = require("./config");
const { provisionPhpIni } = require("./phpini");
const { provisionApache } = require("./apache");
const { initializeDatabase } = require("./database");
const { registerOpsRoutes } = require("./api");
const { startApache, startSleep } = require("./runtime");

function main() {
  fs.umask(0o027);

  if (!validateEnvironment()) {
    throw new Error("Environment validation failed");
  }

  const layout = detectLayout();
  setupDirectories();
  provisionPhpIni();
  provisionApache(layout);
  provisionDaloradiusConfig(layout);

  if (SLEEP_MODE) {
    log.info("Sleep mode");
    startSleep();
    return;
  }

  initializeDatabase();

  try {
    registerOpsRoutes();
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  startApache();
  log.info("Entrypoint complete");
}

main();
