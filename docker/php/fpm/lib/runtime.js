// runtime.js — shared ezx supervision builders for PHP-FPM.
const { chain, log } = require("ezx");
const { parseListenPort } = require("./phpfpm");

function serviceLog(logDir, name) {
  return {
    stdout: "file",
    stderr: "file",
    filePath: logDir + "/" + name + ".log",
    maxBytes: 50 * 1024 * 1024,
    maxBackups: 5,
  };
}

function phpFpmNode(opts) {
  const confPath = opts.confPath || "/opt/containers/config/php-fpm.conf";
  const logDir = opts.logDir || "/opt/containers/logs/php-fpm";
  const interval = Number(opts.readyInterval || 1);
  const maxAttempts = Number(opts.readyMaxAttempts || 30);
  const listenPort = parseListenPort(opts.listen || "0.0.0.0:9000");

  const node = {
    name: opts.name || "php-fpm",
    process: {
      binaryPath: opts.binaryPath || "/usr/local/sbin/php-fpm",
      arguments: ["-F", "-y", confPath],
      user: opts.user || "www-data",
      group: opts.group || "www-data",
      log: serviceLog(logDir, opts.logName || "supervisor"),
    },
    // SIGQUIT requests a graceful shutdown of PHP-FPM workers; SIGTERM/SIGINT
    // are forwarded directly by ezx.
    forwardSignals: ["SIGTERM", "SIGINT", "SIGQUIT", "SIGUSR2"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };

  if (listenPort !== null) {
    node.readiness = {
      type: "tcp",
      tcp: { host: "127.0.0.1", port: listenPort },
      interval: interval * 1e9,
      timeout: 5e9,
      maxAttempts,
    };
  }

  return node;
}

function startPhpFpm(opts) {
  chain.run({ nodes: [phpFpmNode(opts)] });
  log.info("PHP-FPM supervision started");
}

function startSleep() {
  chain.run({
    nodes: [
      {
        name: "sleep",
        process: {},
        restart: { mode: "always", backoff: 1e9 },
      },
    ],
  });
}

module.exports = {
  serviceLog,
  phpFpmNode,
  startPhpFpm,
  startSleep,
};
