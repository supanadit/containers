// main.js — ezx bootstrap entrypoint for php-swoole.
const { api, chain, fs, log, probe } = require("ezx");
const env = require("./env");
const { ensureOwned, chmodBestEffort, chownBestEffort } = require("../../lib/php-fpm/fs");
const { provisionPhpIni } = require("../../lib/php-fpm/phpini");
const { serviceLog, startSleep } = require("../../lib/php-fpm/runtime");

const OWNER = env.PHP_USER + ":" + env.PHP_GROUP;

function buildArguments() {
  if (env.SWOOLE_ARGS) {
    return String(env.SWOOLE_ARGS).trim().split(/\s+/).filter(Boolean);
  }
  if (env.SWOOLE_SCRIPT && fs.exists(env.SWOOLE_SCRIPT)) {
    return [env.SWOOLE_SCRIPT];
  }
  return [];
}

function setupDirectories() {
  for (const dir of [
    env.DATA_DIR,
    env.CONFIG_DIR,
    env.LOG_DIR,
    env.RUN_DIR,
    env.SWOOLE_LOG_DIR,
    env.DOCUMENT_ROOT,
    env.PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

function provisionSwooleIni() {
  const path = env.PHP_CONF_D + "/20-swoole.ini";
  const content = [
    "; Managed by ezx bootstrap — Swoole extension",
    "extension=swoole.so",
    "swoole.use_shortname=" + (env.SWOOLE_SHORTNAME ? "On" : "Off"),
    "",
  ].join("\n");
  fs.write(path, content, { mode: 0o644 });
  chownBestEffort(path, OWNER, false);
  chmodBestEffort(path, 0o644);
}

function handleHealth(hasServer) {
  const proc = hasServer ? probe.process("php") : true;
  const tcp = hasServer && proc ? probe.tcp("127.0.0.1", Number(env.SWOOLE_PORT)) : true;
  const http =
    hasServer && env.SWOOLE_HEALTH_PATH && tcp
      ? probe.http("http://127.0.0.1:" + env.SWOOLE_PORT + env.SWOOLE_HEALTH_PATH, 200)
      : true;
  const disk = probe.disk(env.DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && tcp && http && disk && zombies,
    checks: {
      process: proc,
      tcp: hasServer ? tcp : null,
      http: env.SWOOLE_HEALTH_PATH ? http : null,
      disk,
      zombies,
    },
  };
}

function main() {
  fs.umask(0o027);

  if (!fs.exists(env.SWOOLE_BINARY)) {
    throw new Error("PHP binary not found at " + env.SWOOLE_BINARY);
  }

  setupDirectories();
  provisionSwooleIni();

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
  const runServer = !env.SLEEP_MODE && args.length > 0;

  try {
    api.get("/health/comprehensive", () => handleHealth(runServer));
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  if (!runServer) {
    log.info(env.SLEEP_MODE ? "Sleep mode" : "No SWOOLE_ARGS or SWOOLE_SCRIPT found; idling in sleep mode");
    startSleep();
    return;
  }

  chain.run({
    nodes: [
      {
        name: "swoole",
        process: {
          binaryPath: env.SWOOLE_BINARY,
          arguments: args,
          user: env.SWOOLE_RUN_USER,
          group: env.SWOOLE_RUN_GROUP,
          log: serviceLog(env.SWOOLE_LOG_DIR, "supervisor"),
        },
        readiness: {
          type: "tcp",
          tcp: { host: "127.0.0.1", port: Number(env.SWOOLE_PORT) },
          interval: env.READY_ATTEMPT_INTERVAL * 1e9,
          timeout: 5e9,
          maxAttempts: env.READY_MAX_ATTEMPTS,
        },
        forwardSignals: ["SIGTERM", "SIGINT", "SIGUSR1", "SIGUSR2"],
        shutdown: { timeout: 60e9, forceKill: true },
        restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
      },
    ],
  });
  log.info("Swoole supervision started");
}

main();
