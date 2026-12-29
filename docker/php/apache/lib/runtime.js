// runtime.js — shared ezx supervision builders for Apache httpd and the
// optional apache_exporter sidecar.
const { chain, log } = require("ezx");

function serviceLog(logDir, name) {
  return {
    stdout: "file",
    stderr: "file",
    filePath: logDir + "/" + name + ".log",
    maxBytes: 50 * 1024 * 1024,
    maxBackups: 5,
  };
}

function apacheNode(opts) {
  const port = Number(opts.port || 80);
  const logDir = opts.logDir || "/opt/containers/logs/apache";
  const interval = Number(opts.readyInterval || 1);
  const maxAttempts = Number(opts.readyMaxAttempts || 30);

  return {
    name: opts.name || "apache",
    process: {
      binaryPath: opts.binaryPath || "/usr/local/apache2/bin/httpd",
      arguments: opts.arguments || ["-D", "FOREGROUND"],
      user: opts.user || "root",
      group: opts.group || "root",
      log: serviceLog(logDir, opts.logName || "supervisor"),
    },
    readiness: {
      type: "tcp",
      tcp: { host: "127.0.0.1", port },
      interval: interval * 1e9,
      timeout: 5e9,
      maxAttempts,
    },
    forwardSignals: ["SIGTERM", "SIGINT", "SIGHUP", "SIGWINCH"],
    shutdown: { timeout: 60e9, forceKill: true },
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function exporterNode(opts) {
  const port = opts.apachePort || "80";
  const exporterPort = opts.exporterPort || "9117";
  const logDir = opts.logDir || "/opt/containers/logs/apache";

  return {
    name: "apache-exporter",
    dependsOn: [opts.parentName || "apache"],
    needParentReady: true,
    optional: true,
    process: {
      binaryPath: opts.exporterBin || "/usr/local/bin/apache_exporter",
      arguments: [
        "--scrape_uri=http://127.0.0.1:" + port + "/server-status?auto",
        "--web.listen-address=:" + exporterPort,
      ],
      user: opts.user || "www-data",
      group: opts.group || "www-data",
      log: serviceLog(logDir, "apache-exporter"),
    },
    forwardSignals: ["SIGTERM", "SIGINT"],
    restart: { mode: "on-failure", maxRetries: 3, backoff: 2e9 },
  };
}

function startApache(opts) {
  const nodes = [apacheNode(opts)];
  if (opts.exporter && opts.status) {
    nodes.push(
      exporterNode({
        parentName: opts.name || "apache",
        apachePort: opts.port || "80",
        exporterPort: opts.exporterPort || "9117",
        logDir: opts.logDir || "/opt/containers/logs/apache",
        user: opts.exporterUser || "www-data",
        group: opts.exporterGroup || "www-data",
      }),
    );
  }
  chain.run({ nodes });
  log.info("Apache supervision started");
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
  apacheNode,
  exporterNode,
  startApache,
  startSleep,
};
