// phpfpm.js — generate a deterministic, container-owned php-fpm.conf so
// php-fpm runs cleanly as www-data under ezx supervision (standalone or
// alongside nginx / caddy).
const { fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("./fs");

function num(value, def) {
  const n = parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : def;
}

// parseListenPort — extract numeric TCP port from "0.0.0.0:9000", "127.0.0.1:9000",
// or "9000". Returns null for Unix socket paths (e.g. "/opt/containers/run/php-fpm.sock").
function parseListenPort(listen) {
  if (!listen || String(listen).startsWith("/")) return null;
  const str = String(listen);
  const idx = str.lastIndexOf(":");
  const raw = idx >= 0 ? str.slice(idx + 1) : str;
  const port = parseInt(raw, 10);
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
}

function renderPhpFpmConf(opts) {
  const runDir = opts.runDir || "/opt/containers/run";
  const logDir = opts.logDir || "/opt/containers/logs/php-fpm";
  const listen = opts.listen || "0.0.0.0:9000";
  const pm = opts.pm || "dynamic";
  const low = !!opts.lowMemory;

  const maxChildren = num(opts.maxChildren, low ? 5 : 20);
  const startServers = num(opts.startServers, low ? 2 : 4);
  const minSpare = num(opts.minSpareServers, low ? 1 : 2);
  const maxSpare = num(opts.maxSpareServers, low ? 3 : 6);
  const maxRequests = num(opts.maxRequests, low ? 200 : 1000);
  const processIdleTimeout = opts.processIdleTimeout || "10s";
  const clearEnv = opts.clearEnv ? "yes" : "no";

  const L = [
    "; php-fpm.conf — managed by ezx bootstrap. Do not edit by hand.",
    "[global]",
    "pid = " + runDir + "/php-fpm.pid",
    "error_log = " + logDir + "/error.log",
    "log_level = " + (opts.logLevel || "notice"),
    "daemonize = no",
    "",
    "[www]",
    "user = " + (opts.user || "www-data"),
    "group = " + (opts.group || "www-data"),
    "listen = " + listen,
  ];

  if (String(listen).startsWith("/")) {
    L.push("listen.mode = 0660");
  }

  L.push("pm = " + pm);
  L.push("pm.max_children = " + maxChildren);
  if (pm === "dynamic") {
    L.push("pm.start_servers = " + startServers);
    L.push("pm.min_spare_servers = " + minSpare);
    L.push("pm.max_spare_servers = " + maxSpare);
  } else if (pm === "ondemand") {
    L.push("pm.process_idle_timeout = " + processIdleTimeout);
  }
  L.push("pm.max_requests = " + maxRequests);

  if (opts.statusPath) {
    L.push("pm.status_path = " + opts.statusPath);
  }
  L.push("ping.path = " + (opts.pingPath || "/ping"));
  L.push("ping.response = pong");
  L.push("clear_env = " + clearEnv);
  L.push("catch_workers_output = yes");
  L.push("decorate_workers_output = no");
  L.push("access.log = " + (opts.accessLog || "/dev/null"));
  L.push("");

  return L.join("\n");
}

function provisionPhpFpm(opts) {
  const confPath = opts.confPath || "/opt/containers/config/php-fpm.conf";
  const userConf = opts.userConf || confPath + ".user";
  const owner = opts.owner || "www-data:www-data";

  if (opts.customConfig && fs.exists(confPath)) {
    log.info("Using user-supplied PHP-FPM config at " + confPath);
    return confPath;
  }

  let content = renderPhpFpmConf(opts);
  if (fs.exists(userConf)) {
    content += "include = " + userConf + "\n";
    log.info("Including user PHP-FPM overrides from " + userConf);
  }

  fs.write(confPath, content, { mode: 0o644 });
  chownBestEffort(confPath, owner, false);
  chmodBestEffort(confPath, 0o644);
  log.info(
    "Configured PHP-FPM (" +
      (opts.pm || "dynamic") +
      ", listen=" +
      (opts.listen || "0.0.0.0:9000") +
      ")",
  );
  return confPath;
}

module.exports = {
  parseListenPort,
  renderPhpFpmConf,
  provisionPhpFpm,
};
