// runtime.js — shared ezx supervision chain for php-fpm -> nginx -> optional
// nginx-prometheus-exporter.
const { chain, log } = require("ezx");
const { phpFpmNode, serviceLog, startSleep } = require("../php-fpm/runtime");

function nginxNode(opts) {
  const port = Number(opts.port || 80);
  const confPath = opts.confPath || "/opt/containers/config/nginx/nginx.conf";
  const logDir = opts.logDir || "/opt/containers/logs/nginx";
  const interval = Number(opts.readyInterval || 1);
  const maxAttempts = Number(opts.readyMaxAttempts || 30);

  return {
    name: opts.name || "nginx",
    dependsOn: [opts.fpmNodeName || "php-fpm"],
    needParentReady: true,
    process: {
      binaryPath: opts.binaryPath || "/usr/local/nginx/sbin/nginx",
      arguments: ["-c", confPath, "-g", "daemon off;"],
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
    forwardSignals: ["SIGTERM", "SIGINT", "SIGQUIT", "SIGHUP"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function nginxExporterNode(opts) {
  const statusPort = opts.statusPort || "8082";
  const exporterPort = opts.exporterPort || "9113";
  const logDir = opts.logDir || "/opt/containers/logs/nginx";

  return {
    name: "nginx-exporter",
    dependsOn: [opts.nginxNodeName || "nginx"],
    needParentReady: true,
    optional: true,
    process: {
      binaryPath: opts.exporterBin || "/usr/local/bin/nginx-prometheus-exporter",
      arguments: [
        "--nginx.scrape-uri=http://127.0.0.1:" + statusPort + "/stub_status",
        "--web.listen-address=:" + exporterPort,
      ],
      user: opts.user || "www-data",
      group: opts.group || "www-data",
      log: serviceLog(logDir, "nginx-exporter"),
    },
    forwardSignals: ["SIGTERM", "SIGINT"],
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function startPhpNginx(opts) {
  const nodes = [
    phpFpmNode(opts.fpm),
    nginxNode(opts.nginx),
  ];
  if (opts.exporter && opts.status) {
    nodes.push(nginxExporterNode(opts.exporterOpts || {}));
  }
  chain.run({ nodes });
  log.info("PHP-NGINX supervision started");
}

module.exports = {
  nginxNode,
  nginxExporterNode,
  startPhpNginx,
  startSleep,
};
