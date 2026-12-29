// runtime.js — shared ezx supervision chain for php-fpm -> caddy.
const { chain, log } = require("ezx");
const { phpFpmNode, serviceLog, startSleep } = require("../php-fpm/runtime");

function caddyNode(opts) {
  const port = Number(opts.port || 80);
  const confPath = opts.confPath || "/opt/containers/config/caddy/Caddyfile";
  const logDir = opts.logDir || "/opt/containers/logs/caddy";
  const interval = Number(opts.readyInterval || 1);
  const maxAttempts = Number(opts.readyMaxAttempts || 30);

  return {
    name: opts.name || "caddy",
    dependsOn: [opts.fpmNodeName || "php-fpm"],
    needParentReady: true,
    process: {
      binaryPath: opts.binaryPath || "/usr/local/bin/caddy",
      arguments: ["run", "--config", confPath, "--adapter", "caddyfile"],
      user: opts.user || "root",
      group: opts.group || "root",
      log: serviceLog(logDir, "supervisor"),
    },
    readiness: {
      type: "tcp",
      tcp: { host: "127.0.0.1", port },
      interval: interval * 1e9,
      timeout: 5e9,
      maxAttempts,
    },
    forwardSignals: ["SIGTERM", "SIGINT"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function startPhpCaddy(opts) {
  const nodes = [
    phpFpmNode(opts.fpm),
    caddyNode(opts.caddy),
  ];
  chain.run({ nodes });
  log.info("PHP-Caddy supervision started");
}

module.exports = {
  caddyNode,
  startPhpCaddy,
  startSleep,
};
