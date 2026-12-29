// main.js — ezx bootstrap entrypoint for the standalone php-apache container.
const { fs, log } = require("ezx");
const env = require("./env");
const { validateEnvironment } = require("./validation");
const { setupDirectories, OWNER } = require("./directories");
const { registerOpsRoutes } = require("./api");
const { startApache, startSleep } = require("./runtime");
const { provisionPhpIni } = require("../../lib/php-apache/phpini");
const {
  provisionHttpdBase,
  provisionMpm,
  provisionStatus,
  provisionExporterConfig,
  provisionSecurity,
  provisionPerformance,
} = require("../../lib/php-apache/apache");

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

  provisionHttpdBase({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    documentRoot: env.APACHE_DOCUMENT_ROOT,
    user: env.APACHE_USER,
    group: env.APACHE_GROUP,
    runAsRoot: env.APACHE_RUN_USER === "root",
    port: env.APACHE_PORT,
    serverName: env.APACHE_SERVER_NAME,
    runDir: env.RUN_DIR,
    logDir: env.APACHE_LOG_DIR,
    allowOverride: env.APACHE_ALLOW_OVERRIDE,
    directoryIndex: env.APACHE_DIRECTORY_INDEX,
    includeSitesEnabled: true,
  });

  provisionMpm({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    mpmConf: env.APACHE_MPM_CONF,
    mpm: env.APACHE_MPM,
    lowMemory: env.APACHE_LOW_MEMORY_MODE,
    includeConfig: env.APACHE_INCLUDE_CONFIG_MPM,
    custom: env.APACHE_CUSTOM_MPM,
    settings: {
      preforkStartServers: env.APACHE_MPM_PREFORK_START_SERVERS,
      preforkMinSpareServers: env.APACHE_MPM_PREFORK_MIN_SPARE_SERVERS,
      preforkMaxSpareServers: env.APACHE_MPM_PREFORK_MAX_SPARE_SERVERS,
      preforkMaxRequestWorkers: env.APACHE_MPM_PREFORK_MAX_REQUEST_WORKERS,
      preforkMaxRequestsPerChild: env.APACHE_MPM_PREFORK_MAX_REQUESTS_PER_CHILD,
    },
  });

  provisionStatus({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    statusConf: env.APACHE_STATUS_CONF,
    enabled: env.APACHE_STATUS,
    public: env.APACHE_STATUS_PUBLIC,
    owner: OWNER,
  });

  provisionExporterConfig({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    exporter: env.APACHE_EXPORTER,
    status: env.APACHE_STATUS,
  });

  provisionPerformance({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    perfConf: env.APACHE_PERFORMANCE_CONF,
    compression: env.IS_COMPRESSION,
    expiresCaching: env.IS_EXPIRES_CACHING,
    brotli: env.APACHE_BROTLI,
    brotliQuality: env.APACHE_BROTLI_QUALITY,
    compressTypes: env.APACHE_COMPRESS_TYPES,
    expiresAssets: env.APACHE_EXPIRES_ASSETS,
    expiresHtml: env.APACHE_EXPIRES_HTML,
    owner: OWNER,
  });

  provisionSecurity({
    apacheRoot: env.APACHE_ROOT,
    apacheConf: env.APACHE_CONF,
    securityConf: env.APACHE_SECURITY_CONF,
    documentRoot: env.APACHE_DOCUMENT_ROOT,
    hideServerInfo: env.IS_HIDE_SERVER_INFO,
    disableDirlist: env.IS_DISABLE_DIRLIST,
    disableTrace: env.IS_DISABLE_TRACE,
    securityHeaders: env.IS_SECURITY_HEADERS,
    slowlorisProtect: env.IS_SLOWLORIS_PROTECT,
    hsts: env.IS_HSTS,
    reqTimeout: env.APACHE_REQTIMEOUT,
    rateLimit: env.APACHE_RATE_LIMIT,
    maxKeepAliveRequests: env.APACHE_MAX_KEEPALIVE_REQUESTS,
    trustedProxyIps: env.TRUSTED_PROXY_IPS,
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

  startApache();
  log.info("Entrypoint complete");
}

main();
