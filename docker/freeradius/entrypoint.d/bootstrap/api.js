// api.js — operator-facing routes on the shared ezx health server
// (EZX_HEALTH_ADDR). Registered BEFORE chain.run.
const { api, probe } = require("ezx");
const {
  DATA_DIR,
  RADTEST_BIN,
  RADIUS_AUTH_PORT,
  RADIUS_AUTH_TYPE,
  RADIUS_DEFAULT_SECRET,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
} = require("./env");

function checkProcess() {
  return probe.process("radiusd");
}

function checkRadiusAuth() {
  if (RADIUS_AUTH_TYPE !== "files" || !FREERADIUS_USER_NAME || !FREERADIUS_USER_PASSWORD) {
    return true;
  }
  return probe.exec(
    RADTEST_BIN,
    FREERADIUS_USER_NAME,
    FREERADIUS_USER_PASSWORD,
    "127.0.0.1:" + RADIUS_AUTH_PORT,
    "0",
    RADIUS_DEFAULT_SECRET,
  );
}

function handleHealth() {
  const proc = checkProcess();
  const auth = proc ? checkRadiusAuth() : false;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && auth && disk && zombies,
    checks: {
      process: proc,
      auth,
      authType: RADIUS_AUTH_TYPE,
      disk,
      zombies,
    },
  };
}

function registerOpsRoutes() {
  api.get("/health/comprehensive", () => handleHealth());
}

module.exports = {
  registerOpsRoutes,
  handleHealth,
};
