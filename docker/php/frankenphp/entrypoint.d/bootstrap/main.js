// main.js — ezx bootstrap entrypoint for frankenphp.
const { api, chain, fs, log, probe } = require("ezx");
const env = require("./env");
const { ensureOwned } = require("../../lib/frankenphp/fs");
const { provisionPhpIni } = require("../../lib/frankenphp/phpini");
const { provisionFrankenPhp } = require("../../lib/frankenphp/frankenphp");

const OWNER = env.WEB_USER + ":" + env.WEB_GROUP;

function setupDirectories() {
  for (const dir of [
    env.DATA_DIR,
    env.CONFIG_DIR,
    env.LOG_DIR,
    env.RUN_DIR,
    env.FRANKENPHP_DATA_DIR,
    env.FRANKENPHP_CONF_DIR,
    env.FRANKENPHP_CONF_D,
    env.FRANKENPHP_LOG_DIR,
    env.FRANKENPHP_DOCUMENT_ROOT,
    env.PHP_CONF_D,
  ]) {
    ensureOwned(dir, 0o755, OWNER);
  }
}

function handleHealth() {
  const proc = probe.process("frankenphp");
  const tcp = proc ? probe.tcp("127.0.0.1", Number(env.FRANKENPHP_PORT)) : false;
  const http =
    env.HEALTHCHECK_PATH && tcp
      ? probe.http("http://127.0.0.1:" + env.FRANKENPHP_PORT + env.HEALTHCHECK_PATH, 200)
      : true;
  const disk = probe.disk(env.DATA_DIR, 10, 100);
  const zombies = probe.zombies() === 0;

  return {
    healthy: proc && tcp && http && disk && zombies,
    checks: {
      process: proc,
      tcp,
      http: env.HEALTHCHECK_PATH ? http : null,
      metrics: env.CADDY_METRICS,
      disk,
      zombies,
    },
  };
}

function main() {
  fs.umask(0o027);

  if (!fs.exists(env.FRANKENPHP_BIN)) {
    throw new Error("frankenphp binary not found at " + env.FRANKENPHP_BIN);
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
    exposePhp: env.PHP_EXPOSE,
    opcacheEnable: env.PHP_OPCACHE_ENABLE,
    opcacheMemory: env.PHP_OPCACHE_MEMORY,
    opcacheMaxAcceleratedFiles: env.PHP_OPCACHE_MAX_ACCELERATED_FILES,
    extensions: env.PHP_EXTENSIONS,
  });

  const confPath = provisionFrankenPhp({
    confPath: env.FRANKENPHP_CONF,
    customConfig: env.FRANKENPHP_CUSTOM_CONFIG,
    confD: env.FRANKENPHP_CONF_D,
    logDir: env.FRANKENPHP_LOG_DIR,
    port: env.FRANKENPHP_PORT,
    siteAddress: env.FRANKENPHP_SITE_ADDRESS,
    documentRoot: env.FRANKENPHP_DOCUMENT_ROOT,
    numThreads: env.FRANKENPHP_NUM_THREADS,
    worker: env.FRANKENPHP_WORKER,
    workerNum: env.FRANKENPHP_WORKER_NUM,
    autoHttps: env.FRANKENPHP_AUTO_HTTPS,
    metrics: env.CADDY_METRICS,
    metricsPort: env.CADDY_METRICS_PORT,
    hideServerInfo: env.IS_HIDE_SERVER_INFO,
    securityHeaders: env.IS_SECURITY_HEADERS,
    hsts: env.IS_HSTS,
    trustedProxyIps: env.TRUSTED_PROXY_IPS,
    compression: env.IS_COMPRESSION,
    expiresCaching: env.IS_EXPIRES_CACHING,
    owner: OWNER,
  });

  if (env.SLEEP_MODE) {
    log.info("Sleep mode");
    chain.run({ nodes: [{ name: "sleep", process: {}, restart: { mode: "always", backoff: 1e9 } }] });
    return;
  }

  try {
    api.get("/health/comprehensive", () => handleHealth());
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  chain.run({
    nodes: [
      {
        name: "frankenphp",
        process: {
          binaryPath: env.FRANKENPHP_BIN,
          arguments: ["run", "--config", confPath, "--adapter", "caddyfile"],
          user: env.FRANKENPHP_RUN_USER,
          group: env.FRANKENPHP_RUN_GROUP,
          log: {
            stdout: "file",
            stderr: "file",
            filePath: env.FRANKENPHP_LOG_DIR + "/supervisor.log",
            maxBytes: 50 * 1024 * 1024,
            maxBackups: 5,
          },
        },
        readiness: {
          type: "tcp",
          tcp: { host: "127.0.0.1", port: Number(env.FRANKENPHP_PORT) },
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
  log.info("FrankenPHP supervision started");
}

main();
