// apache.js — shared Apache httpd configuration helpers for php-apache and
// child PHP containers (WordPress, daloRADIUS, custom PHP apps).
//
// All transforms use ezx's idempotent editor verbs or fully-regenerated extra
// include files so container restarts converge cleanly.
const { editor, fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("./fs");

const DEFAULT_APACHE_ROOT = "/usr/local/apache2";
const DEFAULT_MODULES = ["rewrite", "headers", "env", "mime", "dir"];
const DEFAULT_REQTIMEOUT = "header=20-40,MinRate=500 body=20,MinRate=500";
const DEFAULT_COMPRESS_TYPES = [
  "text/html",
  "text/plain",
  "text/xml",
  "text/css",
  "text/javascript",
  "text/x-component",
  "application/javascript",
  "application/x-javascript",
  "application/json",
  "application/xml",
  "application/rss+xml",
  "application/atom+xml",
  "application/xhtml+xml",
  "application/ld+json",
  "application/manifest+json",
  "application/vnd.api+json",
  "application/x-font-ttf",
  "font/ttf",
  "font/otf",
  "font/woff",
  "font/woff2",
  "image/svg+xml",
];
const DEFAULT_COMPRESS_EXCLUDED =
  "\\.(?:gif|jpe?g|png|webp|avif|ico|gz|zip|bz2|rar|7z|mp4|m4v|mov|webm|mp3|ogg|woff2?|pdf)$";

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function num(value, def) {
  const n = parseInt(value, 10);
  return Number.isInteger(n) ? n : def;
}

function enableModule(conf, name) {
  conf.line(
    "^\\s*#?\\s*LoadModule\\s+" + name + "_module\\b",
    "LoadModule " + name + "_module modules/mod_" + name + ".so",
  );
}

function setModule(conf, name, enabled) {
  conf.line(
    "^\\s*#?\\s*LoadModule\\s+" + name + "_module\\b",
    (enabled ? "" : "#") + "LoadModule " + name + "_module modules/mod_" + name + ".so",
  );
}

// mpmSettings — resolve effective MPM tuning values. Non-ZTS mod_php requires
// prefork, so prefork is the safe default.
function mpmSettings(opts) {
  const mpm = opts.mpm || "prefork";
  const low = !!opts.lowMemory;
  const s = opts.settings || {};

  if (mpm === "worker") {
    return {
      StartServers: num(s.workerStartServers, low ? 1 : 3),
      MinSpareThreads: num(s.workerMinSpareThreads, low ? 10 : 75),
      MaxSpareThreads: num(s.workerMaxSpareThreads, low ? 25 : 250),
      ThreadsPerChild: num(s.workerThreadsPerChild, low ? 10 : 25),
      MaxRequestWorkers: num(s.workerMaxRequestWorkers, low ? 50 : 400),
      MaxConnectionsPerChild: num(s.workerMaxConnectionsPerChild, low ? 100 : 10000),
    };
  }
  if (mpm === "event") {
    return {
      StartServers: num(s.eventStartServers, low ? 1 : 3),
      MinSpareThreads: num(s.eventMinSpareThreads, low ? 10 : 75),
      MaxSpareThreads: num(s.eventMaxSpareThreads, low ? 25 : 250),
      ThreadsPerChild: num(s.eventThreadsPerChild, low ? 10 : 25),
      MaxRequestWorkers: num(s.eventMaxRequestWorkers, low ? 50 : 400),
      MaxConnectionsPerChild: num(s.eventMaxConnectionsPerChild, low ? 100 : 10000),
    };
  }
  return {
    StartServers: num(s.preforkStartServers, low ? 2 : 5),
    MinSpareServers: num(s.preforkMinSpareServers, low ? 1 : 5),
    MaxSpareServers: num(s.preforkMaxSpareServers, low ? 3 : 10),
    MaxRequestWorkers: num(s.preforkMaxRequestWorkers, low ? 10 : 250),
    MaxConnectionsPerChild: num(s.preforkMaxRequestsPerChild, low ? 100 : 10000),
  };
}

// provisionHttpdBase — configure stock httpd.conf for a PHP + Apache document
// root, port, mod_php handler, and runtime paths.
function provisionHttpdBase(opts) {
  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  const docRoot = opts.documentRoot || "/var/www/html";
  const workerUser = opts.user || "www-data";
  const workerGroup = opts.group || "www-data";
  const runAsRoot = opts.runAsRoot !== false;
  const port = opts.port || "80";
  const serverName = opts.serverName || "localhost";
  const runDir = opts.runDir || "/opt/containers/run";
  const logDir = opts.logDir || "/opt/containers/logs/apache";
  const allowOverride = opts.allowOverride || "All";
  const directoryIndex = opts.directoryIndex || "index.php index.html";
  const modules = opts.modules || DEFAULT_MODULES;
  const owner = workerUser + ":" + workerGroup;

  const conf = editor.open(apacheConf);

  conf.property("ServerRoot", '"' + apacheRoot + '"');
  conf.property("ServerName", serverName);
  conf.property("PidFile", '"' + runDir + '/httpd.pid"');
  conf.property("Mutex", "file:" + runDir);
  conf.property("DocumentRoot", '"' + docRoot + '"');
  conf.property("DirectoryIndex", directoryIndex);
  conf.property("ErrorLog", '"' + logDir + '/error.log"');
  conf.property("CustomLog", '"' + logDir + '/access.log" common');

  if (runAsRoot) {
    conf.property("User", workerUser);
    conf.property("Group", workerGroup);
  }

  // Replace stock Listen directive with the configured port(s).
  const ports = Array.isArray(opts.ports) ? opts.ports : [port];
  conf.remove("^\\s*Listen\\s+");
  for (const p of ports) {
    conf.ensure("Listen " + p);
  }

  // Retarget the stock htdocs <Directory> block once so restarts stay idempotent.
  const alreadyRetargeted = new RegExp(
    '^\\s*<Directory\\s+"' + escapeRegExp(docRoot) + '">',
    "m",
  ).test(conf.read());
  if (!alreadyRetargeted) {
    conf.line('^\\s*<Directory\\s+"/usr/local/apache2/htdocs">', '<Directory "' + docRoot + '">');
    const dir = conf.wrap('<Directory "' + docRoot + '">', "</Directory>");
    dir.property("AllowOverride", allowOverride);
    dir.property("Require", "all granted");
  }

  // Load mod_php once and map .php files via FilesMatch.
  if (!/^\s*LoadModule\s+php_module\b/m.test(conf.read())) {
    conf.add("LoadModule", "php_module modules/libphp.so");
  }
  const phpBlock = conf.sectionNamed("php-apache-handler", "# BEGIN PHP-APACHE HANDLER", "# END PHP-APACHE HANDLER");
  phpBlock.reset();
  phpBlock.ensure("<FilesMatch \\.php$>");
  phpBlock.ensure("    SetHandler application/x-httpd-php");
  phpBlock.ensure("</FilesMatch>");

  for (const mod of modules) {
    enableModule(conf, mod);
  }

  if (opts.includeSitesEnabled) {
    conf.ensure("IncludeOptional conf/sites-enabled/*.conf");
  }

  // Always allow persistent drop-in configs and an optional httpd.conf.user override.
  const userConfD = opts.userConfD || "/opt/containers/config/apache/conf.d";
  const userConf = opts.userConf || "/opt/containers/config/apache/httpd.conf.user";
  conf.ensure("IncludeOptional " + userConfD + "/*.conf");
  if (fs.exists(userConf)) {
    conf.ensure("IncludeOptional " + userConf);
    log.info("Including user Apache overrides from " + userConf);
  } else {
    conf.remove("^\\s*IncludeOptional\\s+" + escapeRegExp(userConf) + "\\s*$");
  }

  chownBestEffort(apacheConf, owner, false);
  chmodBestEffort(apacheConf, 0o644);
}

// provisionMpm — select active MPM (default: prefork for mod_php safety) and
// optionally write tuned limits into conf/extra/httpd-mpm.conf.
function provisionMpm(opts) {
  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  const mpmConf = opts.mpmConf || apacheRoot + "/conf/extra/httpd-mpm.conf";
  const mpm = opts.mpm || "prefork";
  const lowMemory = !!opts.lowMemory;
  const includeConfig = !!opts.includeConfig || lowMemory || !!opts.custom;

  const conf = editor.open(apacheConf);
  setModule(conf, "mpm_prefork", mpm === "prefork");
  setModule(conf, "mpm_event", mpm === "event");
  setModule(conf, "mpm_worker", mpm === "worker");

  if (includeConfig) {
    conf.line("^\\s*#?\\s*Include\\s+conf/extra/httpd-mpm\\.conf", "Include conf/extra/httpd-mpm.conf");
  }

  if (includeConfig && (opts.custom || lowMemory)) {
    log.info("Configuring " + (opts.custom ? "custom " : "low-memory ") + mpm + " MPM settings");
    const block = editor.open(mpmConf).wrap(
      "<IfModule mpm_" + mpm + "_module>",
      "</IfModule>",
    );
    block.reset();
    for (const [key, value] of Object.entries(mpmSettings(opts))) {
      block.property(key, String(value));
    }
  }
}

// provisionStatus — enable mod_status and write conf/extra/httpd-status.conf.
function provisionStatus(opts) {
  if (!opts.enabled) return;

  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  const statusConf = opts.statusConf || apacheRoot + "/conf/extra/httpd-status.conf";
  const owner = opts.owner || "www-data:www-data";

  log.info("Enabling Apache server status");
  const conf = editor.open(apacheConf);
  enableModule(conf, "status");

  const status = editor.open(statusConf);
  status.reset();
  status.property("ExtendedStatus", "On");
  const location = status.wrap("<Location /server-status>", "</Location>");
  location.property("SetHandler", "server-status");
  location.property("Require", opts.public ? "all granted" : "local");
  chownBestEffort(statusConf, owner, false);
  chmodBestEffort(statusConf, 0o644);

  conf.line("^\\s*#?\\s*Include\\s+conf/extra/httpd-status\\.conf", "Include conf/extra/httpd-status.conf");
}

// provisionExporterConfig — load mod_info alongside mod_status when the
// apache_exporter sidecar is enabled.
function provisionExporterConfig(opts) {
  if (!(opts.exporter && opts.status)) return;
  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  enableModule(editor.open(apacheConf), "info");
}

// provisionSecurity — generate container-owned conf/extra/httpd-security.conf
// and include it from httpd.conf when any hardening toggle is active.
function provisionSecurity(opts) {
  const active =
    opts.hideServerInfo ||
    opts.disableDirlist ||
    opts.disableTrace ||
    opts.securityHeaders ||
    opts.slowlorisProtect ||
    opts.hsts ||
    !!opts.reqTimeout ||
    !!opts.rateLimit ||
    !!opts.maxKeepAliveRequests ||
    !!opts.trustedProxyIps;

  if (!active) return;

  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  const securityConf = opts.securityConf || apacheRoot + "/conf/extra/httpd-security.conf";
  const docRoot = opts.documentRoot || "/var/www/html";
  const owner = opts.owner || "www-data:www-data";

  const L = [
    "# httpd-security.conf — managed by ezx bootstrap. Do not edit by hand.",
    "",
  ];
  if (opts.hideServerInfo) {
    L.push("ServerTokens Prod");
    L.push("ServerSignature Off");
  }
  if (opts.disableTrace) {
    L.push("TraceEnable Off");
  }
  if (opts.maxKeepAliveRequests) {
    L.push("MaxKeepAliveRequests " + opts.maxKeepAliveRequests);
  }
  if (opts.slowlorisProtect || opts.reqTimeout) {
    L.push("RequestReadTimeout " + (opts.reqTimeout || DEFAULT_REQTIMEOUT));
  }
  if (opts.trustedProxyIps) {
    L.push("RemoteIPHeader X-Forwarded-For");
    for (const cidr of String(opts.trustedProxyIps).split(",")) {
      const v = cidr.trim();
      if (v) L.push("RemoteIPTrustedProxy " + v);
    }
  }
  if (opts.securityHeaders) {
    L.push('Header always set X-Content-Type-Options "nosniff"');
    L.push('Header always set X-Frame-Options "SAMEORIGIN"');
    L.push('Header always set Referrer-Policy "strict-origin-when-cross-origin"');
    L.push('Header always set Permissions-Policy "geolocation=(), microphone=(), camera=()"');
  }
  if (opts.hsts) {
    L.push('Header always set Strict-Transport-Security "max-age=31536000"');
  }
  if (opts.securityHeaders || opts.hideServerInfo) {
    L.push("Header unset X-Powered-By");
  }
  if (opts.disableDirlist) {
    L.push('<Directory "' + docRoot + '">');
    L.push("    Options -Indexes");
    L.push("</Directory>");
  }
  if (opts.rateLimit) {
    L.push('<Location "/">');
    L.push("    SetOutputFilter RATE_LIMIT");
    L.push("    SetEnv rate-limit " + opts.rateLimit);
    L.push("</Location>");
  }
  L.push("");

  fs.write(securityConf, L.join("\n"), { mode: 0o644 });
  chownBestEffort(securityConf, owner, false);
  chmodBestEffort(securityConf, 0o644);

  const conf = editor.open(apacheConf);
  if (opts.trustedProxyIps) enableModule(conf, "remoteip");
  if (opts.rateLimit) enableModule(conf, "ratelimit");
  if (opts.securityHeaders || opts.hsts || opts.hideServerInfo) enableModule(conf, "headers");
  conf.line(
    "^\\s*#?\\s*Include\\s+conf/extra/httpd-security\\.conf\\s*$",
    "Include conf/extra/httpd-security.conf",
  );
}

// provisionPerformance — generate conf/extra/httpd-performance.conf for
// gzip/brotli compression and mod_expires browser caching.
function provisionPerformance(opts) {
  if (!(opts.compression || opts.expiresCaching)) return;

  const apacheRoot = opts.apacheRoot || DEFAULT_APACHE_ROOT;
  const apacheConf = opts.apacheConf || apacheRoot + "/conf/httpd.conf";
  const perfConf = opts.perfConf || apacheRoot + "/conf/extra/httpd-performance.conf";
  const owner = opts.owner || "www-data:www-data";

  const L = [
    "# httpd-performance.conf — managed by ezx bootstrap. Do not edit by hand.",
    "",
  ];
  const conf = editor.open(apacheConf);

  if (opts.compression) {
    const types = opts.compressTypes
      ? String(opts.compressTypes).split(/[,\s]+/).map((t) => t.trim()).filter(Boolean)
      : DEFAULT_COMPRESS_TYPES;

    L.push("AddOutputFilterByType DEFLATE " + types.join(" "));
    if (opts.brotli) {
      L.push("BrotliCompressionQuality " + (opts.brotliQuality || "5"));
      L.push("AddOutputFilterByType BROTLI_COMPRESS " + types.join(" "));
      L.push('SetEnvIfNoCase Accept-Encoding "(?:^|[ ,])br(?:$|[ ,;])" no-gzip');
    }
    L.push("SetEnvIfNoCase Request_URI " + DEFAULT_COMPRESS_EXCLUDED + " no-gzip dont-vary");
    if (opts.brotli) {
      L.push("SetEnvIfNoCase Request_URI " + DEFAULT_COMPRESS_EXCLUDED + " no-brotli");
    }
    L.push("Header append Vary Accept-Encoding env=!dont-vary");

    enableModule(conf, "deflate");
    enableModule(conf, "filter");
    enableModule(conf, "setenvif");
    enableModule(conf, "headers");
    if (opts.brotli) enableModule(conf, "brotli");
  }

  if (opts.expiresCaching) {
    const assets = opts.expiresAssets || "access plus 1 year";
    const html = opts.expiresHtml || "access plus 0 seconds";
    L.push("");
    L.push("ExpiresActive On");
    for (const mime of [
      "text/css", "text/javascript", "application/javascript", "application/x-javascript",
      "image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "image/svg+xml",
      "image/x-icon", "font/woff", "font/woff2", "font/ttf", "font/otf", "video/mp4",
    ]) {
      L.push("ExpiresByType " + mime + ' "' + assets + '"');
    }
    L.push('ExpiresByType text/html "' + html + '"');
    enableModule(conf, "expires");
  }

  L.push("");
  fs.write(perfConf, L.join("\n"), { mode: 0o644 });
  chownBestEffort(perfConf, owner, false);
  chmodBestEffort(perfConf, 0o644);

  conf.line(
    "^\\s*#?\\s*Include\\s+conf/extra/httpd-performance\\.conf\\s*$",
    "Include conf/extra/httpd-performance.conf",
  );
}

module.exports = {
  DEFAULT_APACHE_ROOT,
  DEFAULT_MODULES,
  DEFAULT_REQTIMEOUT,
  DEFAULT_COMPRESS_TYPES,
  escapeRegExp,
  enableModule,
  setModule,
  mpmSettings,
  provisionHttpdBase,
  provisionMpm,
  provisionStatus,
  provisionExporterConfig,
  provisionSecurity,
  provisionPerformance,
};
