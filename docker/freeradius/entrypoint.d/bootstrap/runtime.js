// runtime.js — supervise radiusd under ezx. ezx stays PID 1, drops privileges
// to freerad:freerad, forwards signals, reaps zombies, and rotates logs.
const { chain, log } = require("ezx");
const {
  LOG_DIR,
  RADIUSD_BIN,
  RADDB_DIR,
  RADTEST_BIN,
  RADIUS_USER,
  RADIUS_GROUP,
  RADIUS_AUTH_PORT,
  RADIUS_AUTH_TYPE,
  RADIUS_DEFAULT_SECRET,
  RADIUS_DEBUG,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
  RADIUS_READY_MAX_ATTEMPTS,
  RADIUS_READY_ATTEMPT_INTERVAL,
} = require("./env");

function buildRadiusArgs() {
  const args = ["-f", "-l", "stdout", "-d", RADDB_DIR];
  if (RADIUS_DEBUG) {
    args.push("-x");
  }
  return args;
}

function buildReadiness() {
  // For files auth (default), probe with a real RADIUS Access-Request using radtest.
  // For external backends (sql/ldap/pam), verify the radiusd process is alive so
  // removing the default user does not cause false-negative restarts.
  if (RADIUS_AUTH_TYPE === "files" && FREERADIUS_USER_NAME && FREERADIUS_USER_PASSWORD) {
    return {
      type: "exec",
      exec: [
        RADTEST_BIN,
        FREERADIUS_USER_NAME,
        FREERADIUS_USER_PASSWORD,
        "127.0.0.1:" + RADIUS_AUTH_PORT,
        "0",
        RADIUS_DEFAULT_SECRET,
      ],
      interval: RADIUS_READY_ATTEMPT_INTERVAL * 1e9,
      timeout: 5e9,
      maxAttempts: RADIUS_READY_MAX_ATTEMPTS,
    };
  }
  return {
    type: "exec",
    exec: ["pgrep", "-x", "radiusd"],
    interval: RADIUS_READY_ATTEMPT_INTERVAL * 1e9,
    timeout: 5e9,
    maxAttempts: RADIUS_READY_MAX_ATTEMPTS,
  };
}

function radiusdNode() {
  return {
    name: "freeradius",
    process: {
      binaryPath: RADIUSD_BIN,
      arguments: buildRadiusArgs(),
      user: RADIUS_USER,
      group: RADIUS_GROUP,
      log: {
        stdout: "file",
        stderr: "file",
        filePath: LOG_DIR + "/freeradius.log",
        maxBytes: 50 * 1024 * 1024,
        maxBackups: 5,
      },
    },
    readiness: buildReadiness(),
    forwardSignals: ["SIGTERM", "SIGINT", "SIGHUP"],
    shutdown: { timeout: 30e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 5, backoff: 2e9 },
  };
}

function startFreeRadius() {
  chain.run({ nodes: [radiusdNode()] });
  log.info("FreeRADIUS supervision started");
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
  startFreeRadius,
  startSleep,
  radiusdNode,
};
