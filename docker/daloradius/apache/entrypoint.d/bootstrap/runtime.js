// runtime.js — supervise Apache httpd under ezx. Both portal ports (3080, 4080)
// are unprivileged, so httpd runs directly as www-data by default.
const { chain, log } = require("ezx");
const {
  APACHE_BIN,
  APACHE_RUN_USER,
  APACHE_RUN_GROUP,
  APACHE_LOG_DIR,
  DALORADIUS_OPERATORS_PORT,
  APACHE_READY_MAX_ATTEMPTS,
  APACHE_READY_ATTEMPT_INTERVAL,
} = require("./env");

function apacheNode() {
  return {
    name: "daloradius-apache",
    process: {
      binaryPath: APACHE_BIN,
      arguments: ["-D", "FOREGROUND"],
      user: APACHE_RUN_USER,
      group: APACHE_RUN_GROUP,
      log: {
        stdout: "file",
        stderr: "file",
        filePath: APACHE_LOG_DIR + "/supervisor.log",
        maxBytes: 50 * 1024 * 1024,
        maxBackups: 5,
      },
    },
    readiness: {
      type: "tcp",
      tcp: { host: "127.0.0.1", port: Number(DALORADIUS_OPERATORS_PORT) },
      interval: APACHE_READY_ATTEMPT_INTERVAL * 1e9,
      timeout: 5e9,
      maxAttempts: APACHE_READY_MAX_ATTEMPTS,
    },
    forwardSignals: ["SIGTERM", "SIGINT", "SIGHUP", "SIGWINCH"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function startApache() {
  chain.run({ nodes: [apacheNode()] });
  log.info("daloRADIUS Apache supervision started");
}

function startSleep() {
  chain.run({
    nodes: [
      {
        name: "sleep",
        process: {},
        restart: { mode: "always", backoff: 1e9 },
      },
    ],
  });
}

module.exports = {
  startApache,
  startSleep,
  apacheNode,
};
