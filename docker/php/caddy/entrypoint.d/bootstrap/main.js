// main.js — ezx bootstrap entrypoint for the standalone php-caddy container.
const { fs, log } = require("ezx");
const env = require("./env");
const { validateEnvironment } = require("./validation");
const { setupDirectories, OWNER } = require("./directories");
const { registerOpsRoutes } = require("./api");
const { startPhpCaddy, startSleep } = require("./runtime");
const { provisionPhpIni } = require("../../lib/php-fpm/phpini");
const { provisionPhpFpm } = require("../../lib/php-fpm/phpfpm");
const { provisionCaddy } = require("../../lib/php-caddy/caddy");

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
    exposePhp: env.PHP_EXPOSE,
    opcacheEnable: env.PHP_OPCACHE_ENABLE,
    opcacheMemory: env.PHP_OPCACHE_MEMORY,
    opcacheMaxAcceleratedFiles: env.PHP_OPCACHE_MAX_ACCELERATED_FILES,
    extensions: env.PHP_EXTENSIONS,
  });

  provisionPhpFpm({
    confPath: env.PHP_FPM_CONF,
    runDir: env.RUN_DIR,
    logDir: env.PHP_FPM_LOG_DIR,
    listen: env.PHP_FPM_LISTEN,
    pm: env.PHP_FPM_PM,
    lowMemory: env.PHP_FPM_LOW_MEMORY_MODE,
    maxChildren: env.PHP_FPM_MAX_CHILDREN,
    startServers: env.PHP_FPM_START_SERVERS,
    minSpareServers: env.PHP_FPM_MIN_SPARE_SERVERS,
    maxSpareServers: env.PHP_FPM_MAX_SPARE_SERVERS,
    maxRequests: env.PHP_FPM_MAX_REQUESTS,
    processIdleTimeout: env.PHP_FPM_PROCESS_IDLE_TIMEOUT,
    logLevel: env.PHP_FPM_LOG_LEVEL,
    clearEnv: env.PHP_FPM_CLEAR_ENV,
    owner: OWNER,
  });

  provisionCaddy({
    confPath: env.CADDY_CONF,
    customConfig: env.CADDY_CUSTOM_CONFIG,
    confD: env.CADDY_CONF_D,
    logDir: env.CADDY_LOG_DIR,
    port: env.CADDY_PORT,
    siteAddress: env.CADDY_SITE_ADDRESS,
    documentRoot: env.CADDY_DOCUMENT_ROOT,
    fpmListen: env.PHP_FPM_LISTEN,
    autoHttps: env.CADDY_AUTO_HTTPS,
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
    startSleep();
    return;
  }

  try {
    registerOpsRoutes();
  } catch (e) {
    log.warn("Could not register health routes (EZX_HEALTH_ADDR unset?): " + e.message);
  }

  startPhpCaddy();
  log.info("Entrypoint complete");
}

main();
