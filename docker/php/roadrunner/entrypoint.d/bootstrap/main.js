// main.js — ezx bootstrap entrypoint for php-roadrunner.
const { api, chain, fs, log, probe } = require("ezx");
const env = require("./env");
const { ensureOwned } = require("../../lib/php-fpm/fs");
const { provisionPhpIni } = require("../../lib/php-fpm/phpini");
const { serviceLog, startSleep } = require("../../lib/php-fpm/runtime");
const { provisionRoadRunner } = require("../../lib/php-roadrunner/roadrunner");

const OWNER = env.WEB_USER + ":" + env.WEB_GROUP;

function validateEnvironment() {
  if (!fs.exists(env.RR_BIN)) {
    log.error("RoadRunner binary not found at " + env.RR_BIN);
    return false;
  }
  return true;
}

function setupDirectories() {
  for (const dir of [
    env.DATA_DIR,
    env.CONFIG_DIR,
    env.LOG_DIR,
    env.RUN_DIR,
    env.RR_LOG_DIR,
    env.RR_CONF_DIR,
    env.DOCUMENT_ROOT,
    env.PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

function handleHealth() {
  const proc = probe.process("rr");
  const statusTcp = proc ? probe.tcp("127.0.0.1", Number(env.RR_STATUS_PORT)) : false;
  const httpTcp =
    env.RR_WORKER_COMMAND && proc ? probe.tcp("127.0.0.1", Number(env.RR_PORT)) : true;
  const disk = probe.disk(env.DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && statusTcp && httpTcp && disk && zombies,
    checks: {
      process: proc,
      status: statusTcp,
      http: env.RR_WORKER_COMMAND ? httpTcp : null,
      metrics: env.RR_METRICS,
      disk,
      zombies,
    },
  };
}

function main() {
  fs.umask(0o027);

  if (!validateEnvironment()) {
    throw new Error("Environment validation failed");
  }

  setupDirectories();

  provisionPhpIni({
    phpIni: env.PHP_INI,
    confDir: env.PHP_CONF_D,
    extensionDir: env.PHP_EXTENSION_DIR,
    owner: OWNER,
    memoryLimit: env.PHP_MEMORY_LIMIT,
    uploadMaxFilesize: env.PHP_UPLOAD_MAX_FILESIZE,
    postMaxSize: env.PHP_POST_MAX_SIZE,
    maxExecutionTime: env.PHP_MAX_EXECUTION_TIME,
    maxInputTime: env.PHP_MAX_INPUT_TIME,
    timezone: env.PHP_TIMEZONE,
    exposePhp: false,
    opcacheEnable: env.PHP_OPCACHE_ENABLE,
    opcacheMemory: env.PHP_OPCACHE_MEMORY,
    opcacheMaxAcceleratedFiles: env.PHP_OPCACHE_MAX_ACCELERATED_FILES,
    extensions: env.PHP_EXTENSIONS,
  });

  const confPath = provisionRoadRunner({
    confPath: env.RR_CONFIG,
    customConfig: env.RR_CUSTOM_CONFIG,
    port: env.RR_PORT,
    statusPort: env.RR_STATUS_PORT,
    metrics: env.RR_METRICS,
    metricsPort: env.RR_METRICS_PORT,
    rpcPort: env.RR_RPC_PORT,
    workerCommand: env.RR_WORKER_COMMAND,
    numWorkers: env.RR_NUM_WORKERS,
    maxJobs: env.RR_MAX_JOBS,
    logLevel: env.RR_LOG_LEVEL,
    owner: OWNER,
  });

  if (env.SLEEP_MODE) {
    log.info("Sleep mode");
    startSleep();
    return;
  }

  try {
    api.get("/health/comprehensive", () => handleHealth());
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  const readyPort = env.RR_WORKER_COMMAND ? Number(env.RR_PORT) : Number(env.RR_STATUS_PORT);
  chain.run({
    nodes: [
      {
        name: "roadrunner",
        process: {
          binaryPath: env.RR_BIN,
          arguments: ["serve", "-c", confPath],
          user: env.RR_RUN_USER,
          group: env.RR_RUN_GROUP,
          log: serviceLog(env.RR_LOG_DIR, "supervisor"),
        },
        readiness: {
          type: "tcp",
          tcp: { host: "127.0.0.1", port: readyPort },
          interval: env.READY_ATTEMPT_INTERVAL * 1e9,
          timeout: 5e9,
          maxAttempts: env.READY_MAX_ATTEMPTS,
        },
        forwardSignals: ["SIGTERM", "SIGINT"],
        shutdown: { timeout: 60e9, forceKill: true },
        restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
      },
    ],
  });
  log.info("RoadRunner supervision started");
}

main();
