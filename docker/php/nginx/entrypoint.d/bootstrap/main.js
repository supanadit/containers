// main.js — ezx bootstrap entrypoint for the standalone php-nginx container.
const { fs, log } = require("ezx");
const env = require("./env");
const { validateEnvironment } = require("./validation");
const { setupDirectories, OWNER } = require("./directories");
const { registerOpsRoutes } = require("./api");
const { startPhpNginx, startSleep } = require("./runtime");
const { provisionPhpIni } = require("../../lib/php-fpm/phpini");
const { provisionPhpFpm } = require("../../lib/php-fpm/phpfpm");
const { provisionNginx } = require("../../lib/php-nginx/nginx");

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

  provisionNginx({
    confPath: env.NGINX_CONF,
    customConfig: env.NGINX_CUSTOM_CONFIG,
    writeDefaultSite: env.NGINX_WRITE_DEFAULT_SITE,
    confD: env.NGINX_CONF_D,
    runDir: env.RUN_DIR,
    logDir: env.NGINX_LOG_DIR,
    port: env.NGINX_PORT,
    serverName: env.NGINX_SERVER_NAME,
    documentRoot: env.NGINX_DOCUMENT_ROOT,
    indexFiles: env.NGINX_INDEX_FILES,
    frontController: env.NGINX_FRONT_CONTROLLER,
    workerProcesses: env.NGINX_WORKER_PROCESSES,
    workerConnections: env.NGINX_WORKER_CONNECTIONS,
    clientMaxBodySize: env.NGINX_CLIENT_MAX_BODY_SIZE,
    runAsRoot: env.NGINX_RUN_USER === "root",
    user: env.WEB_USER,
    group: env.WEB_GROUP,
    fpmListen: env.PHP_FPM_LISTEN,
    status: env.NGINX_STATUS,
    statusPort: env.NGINX_STATUS_PORT,
    hideServerInfo: env.IS_HIDE_SERVER_INFO,
    securityHeaders: env.IS_SECURITY_HEADERS,
    hsts: env.IS_HSTS,
    trustedProxyIps: env.TRUSTED_PROXY_IPS,
    compression: env.IS_COMPRESSION,
    compressTypes: env.NGINX_COMPRESS_TYPES,
    expiresCaching: env.IS_EXPIRES_CACHING,
    expiresAssets: env.NGINX_EXPIRES_ASSETS,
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

  startPhpNginx();
  log.info("Entrypoint complete");
}

main();
