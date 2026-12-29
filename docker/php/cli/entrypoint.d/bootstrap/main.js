// main.js — ezx bootstrap entrypoint for php-cli (ReactPHP, AMPHP, workers, queues).
const { api, chain, fs, log, probe } = require("ezx");
const env = require("./env");
const { ensureOwned } = require("../../lib/php-fpm/fs");
const { provisionPhpIni } = require("../../lib/php-fpm/phpini");
const { serviceLog, startSleep } = require("../../lib/php-fpm/runtime");

const OWNER = env.PHP_USER + ":" + env.PHP_GROUP;

function parseArgs(raw) {
  if (!raw) return [];
  return String(raw)
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function buildArguments() {
  const args = parseArgs(env.PHP_CLI_ARGS);
  if (args.length > 0) return args;
  if (env.PHP_CLI_SCRIPT) return [env.PHP_CLI_SCRIPT];
  return [];
}

function validateEnvironment() {
  if (!fs.exists(env.PHP_CLI_BINARY)) {
    log.error("PHP binary not found at " + env.PHP_CLI_BINARY);
    return false;
  }
  if (env.PHP_CLI_HEALTH_PORT) {
    const p = parseInt(env.PHP_CLI_HEALTH_PORT, 10);
    if (!Number.isInteger(p) || p < 1 || p > 65535) {
      log.error("Invalid PHP_CLI_HEALTH_PORT: " + env.PHP_CLI_HEALTH_PORT);
      return false;
    }
  }
  return true;
}

function setupDirectories() {
  for (const dir of [
    env.DATA_DIR,
    env.CONFIG_DIR,
    env.LOG_DIR,
    env.RUN_DIR,
    env.PHP_CLI_LOG_DIR,
    env.DOCUMENT_ROOT,
    env.PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

function handleHealth(hasWorker) {
  const proc = hasWorker ? probe.process("php") : true;
  const tcp =
    env.PHP_CLI_HEALTH_PORT && proc
      ? probe.tcp("127.0.0.1", Number(env.PHP_CLI_HEALTH_PORT))
      : true;
  const http =
    env.PHP_CLI_HEALTH_PORT && env.PHP_CLI_HEALTH_PATH && tcp
      ? probe.http("http://127.0.0.1:" + env.PHP_CLI_HEALTH_PORT + env.PHP_CLI_HEALTH_PATH, 200)
      : true;
  const disk = probe.disk(env.DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && tcp && http && disk && zombies,
    checks: {
      process: proc,
      tcp: env.PHP_CLI_HEALTH_PORT ? tcp : null,
      http: env.PHP_CLI_HEALTH_PATH ? http : null,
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

  const args = buildArguments();
  const runWorker = !env.SLEEP_MODE && args.length > 0;

  try {
    api.get("/health/comprehensive", () => handleHealth(runWorker));
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  if (!runWorker) {
    log.info(env.SLEEP_MODE ? "Sleep mode" : "No PHP_CLI_ARGS/PHP_CLI_SCRIPT configured; idling in sleep mode");
    startSleep();
    return;
  }

  const node = {
    name: "php-cli",
    process: {
      binaryPath: env.PHP_CLI_BINARY,
      arguments: args,
      user: env.PHP_USER,
      group: env.PHP_GROUP,
      log: serviceLog(env.PHP_CLI_LOG_DIR, "worker"),
    },
    forwardSignals: ["SIGTERM", "SIGINT", "SIGUSR1", "SIGUSR2"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: env.PHP_CLI_RESTART_MODE, maxRetries: 5, backoff: 2e9 },
  };

  if (env.PHP_CLI_HEALTH_PORT) {
    node.readiness = {
      type: "tcp",
      tcp: { host: "127.0.0.1", port: Number(env.PHP_CLI_HEALTH_PORT) },
      interval: env.READY_ATTEMPT_INTERVAL * 1e9,
      timeout: 5e9,
      maxAttempts: env.READY_MAX_ATTEMPTS,
    };
  }

  chain.run({ nodes: [node] });
  log.info("PHP-CLI supervision started");
}

main();
