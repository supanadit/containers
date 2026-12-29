// api.js — operator-facing routes on the shared ezx health server.
const { api, probe } = require("ezx");
const { DATA_DIR, DALORADIUS_USERS_PORT, DALORADIUS_OPERATORS_PORT } = require("./env");

function handleHealth() {
  const proc = probe.process("httpd");
  const users = proc ? probe.tcp("127.0.0.1", Number(DALORADIUS_USERS_PORT)) : false;
  const operators = proc ? probe.tcp("127.0.0.1", Number(DALORADIUS_OPERATORS_PORT)) : false;
  const disk = probe.disk(DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && users && operators && disk && zombies,
    checks: {
      process: proc,
      usersPortal: users,
      operatorsPortal: operators,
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
