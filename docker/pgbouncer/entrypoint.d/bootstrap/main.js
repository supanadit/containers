// main.js — ezx bootstrap entrypoint for standalone PgBouncer.
const { api, chain, env, fs, log, probe } = require("ezx");

const USER = env.get("PGBOUNCER_USER", "pgbouncer");
const GROUP = env.get("PGBOUNCER_GROUP", "pgbouncer");
const OWNER = USER + ":" + GROUP;
const CONFIG_DIR = env.get("PGBOUNCER_CONFIG_DIR", "/opt/containers/config");
const LOG_DIR = env.get("PGBOUNCER_LOG_DIR", "/opt/containers/logs");
const RUN_DIR = env.get("PGBOUNCER_RUN_DIR", "/opt/containers/run");
const CONF = env.get("PGBOUNCER_CONF", CONFIG_DIR + "/pgbouncer.ini");
const USERLIST = env.get("PGBOUNCER_USERLIST", CONFIG_DIR + "/userlist.txt");
const PORT = env.get("PGBOUNCER_PORT", "6432");
const LISTEN_ADDR = env.get("PGBOUNCER_LISTEN_ADDR", "0.0.0.0");
const DB_HOST = env.get("PGBOUNCER_DB_HOST", "postgresql");
const DB_PORT = env.get("PGBOUNCER_DB_PORT", "5432");
const DB_NAME = env.get("PGBOUNCER_DB_NAME", "*");
const POOL_MODE = env.get("PGBOUNCER_POOL_MODE", "transaction");
const MAX_CLIENT_CONN = env.get("PGBOUNCER_MAX_CLIENT_CONN", "200");
const DEFAULT_POOL_SIZE = env.get("PGBOUNCER_DEFAULT_POOL_SIZE", "25");
const AUTH_TYPE = env.get("PGBOUNCER_AUTH_TYPE", "scram-sha-256");
const CUSTOM_CONFIG = env.bool("PGBOUNCER_CUSTOM_CONFIG", false);

function ensureOwned(dir, mode) {
  fs.ensureDir(dir, { mode });
  try { fs.chownRecursive(dir, OWNER); } catch (e) {}
  try { fs.chmod(dir, mode); } catch (e) {}
}

function renderIni() {
  const lines = [
    "; pgbouncer.ini — managed by ezx bootstrap",
    "[databases]",
    DB_NAME + " = host=" + DB_HOST + " port=" + DB_PORT,
    "",
    "[pgbouncer]",
    "listen_addr = " + LISTEN_ADDR,
    "listen_port = " + PORT,
    "auth_type = " + AUTH_TYPE,
    "auth_file = " + USERLIST,
    "pool_mode = " + POOL_MODE,
    "max_client_conn = " + MAX_CLIENT_CONN,
    "default_pool_size = " + DEFAULT_POOL_SIZE,
    "logfile = " + LOG_DIR + "/pgbouncer.log",
    "pidfile = " + RUN_DIR + "/pgbouncer.pid",
    "unix_socket_dir = " + RUN_DIR,
    "",
  ];
  return lines.join("\n");
}

function main() {
  fs.umask(0o027);
  ensureOwned(CONFIG_DIR, 0o755);
  ensureOwned(LOG_DIR, 0o755);
  ensureOwned(RUN_DIR, 0o755);

  if (CUSTOM_CONFIG && fs.exists(CONF)) {
    log.info("Using user-supplied pgbouncer.ini at " + CONF);
  } else {
    fs.write(CONF, renderIni(), { mode: 0o640 });
    try { fs.chown(CONF, OWNER); } catch (e) {}
  }

  if (!fs.exists(USERLIST)) {
    fs.write(USERLIST, "", { mode: 0o600 });
    try { fs.chown(USERLIST, OWNER); } catch (e) {}
    log.warn("userlist.txt is empty at " + USERLIST + " — mount or populate credentials");
  }

  try {
    api.get("/health/comprehensive", () => {
      const proc = probe.process("pgbouncer");
      const tcp = proc ? probe.tcp("127.0.0.1", Number(PORT)) : false;
      return { healthy: proc && tcp, checks: { process: proc, tcp } };
    });
  } catch (e) {
    log.warn("Could not register health routes: " + e.message);
  }

  chain.run({
    nodes: [
      {
        name: "pgbouncer",
        process: {
          binaryPath: "/usr/local/pgbouncer/bin/pgbouncer",
          arguments: [CONF],
          user: USER,
          group: GROUP,
          log: { dir: LOG_DIR, file: "supervisor.log", maxSizeMB: 10, maxBackups: 3 },
        },
        readiness: {
          type: "tcp",
          tcp: { host: "127.0.0.1", port: Number(PORT) },
          interval: 1e9,
          timeout: 5e9,
          maxAttempts: 30,
        },
        forwardSignals: ["SIGTERM", "SIGINT", "SIGHUP"],
        shutdown: { timeout: 30e9, forceKill: true },
        restart: { mode: "on-failure", maxRetries: 5, backoff: 2e9 },
      },
    ],
  });
}

main();
