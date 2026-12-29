// roadrunner.js — shared RoadRunner v3 configuration generator.
const { fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("../php-fpm/fs");

function renderRoadRunnerYaml(opts) {
  const port = opts.port || "80";
  const statusPort = opts.statusPort || "2114";
  const metricsPort = opts.metricsPort || "2112";
  const rpcPort = opts.rpcPort || "6001";
  const workerCommand = opts.workerCommand || "";
  const numWorkers = opts.numWorkers || "0";
  const maxJobs = opts.maxJobs || "0";
  const logLevel = opts.logLevel || "info";

  const L = [
    '# rr.yaml — managed by ezx bootstrap. Do not edit by hand.',
    'version: "3"',
    "",
    "rpc:",
    '  listen: "tcp://127.0.0.1:' + rpcPort + '"',
    "",
    "logs:",
    "  mode: production",
    "  level: " + logLevel,
    "",
    "status:",
    '  address: "127.0.0.1:' + statusPort + '"',
  ];

  if (opts.metrics) {
    L.push("");
    L.push("metrics:");
    L.push('  address: "0.0.0.0:' + metricsPort + '"');
  }

  if (workerCommand) {
    L.push("");
    L.push("server:");
    L.push('  command: "' + workerCommand.replace(/"/g, '\\"') + '"');
    L.push("");
    L.push("http:");
    L.push('  address: "0.0.0.0:' + port + '"');
    L.push("  pool:");
    L.push("    num_workers: " + numWorkers);
    L.push("    max_jobs: " + maxJobs);
  }

  L.push("");
  return L.join("\n");
}

function provisionRoadRunner(opts) {
  const confPath = opts.confPath || "/opt/containers/config/roadrunner/rr.yaml";
  const owner = opts.owner || "www-data:www-data";

  if (opts.customConfig && fs.exists(confPath)) {
    log.info("Using user-supplied RoadRunner config at " + confPath);
    return confPath;
  }

  fs.write(confPath, renderRoadRunnerYaml(opts), { mode: 0o644 });
  chownBestEffort(confPath, owner, false);
  chmodBestEffort(confPath, 0o644);
  log.info(
    "Configured RoadRunner (status=:" +
      (opts.statusPort || "2114") +
      (opts.workerCommand ? ", http=:" + (opts.port || "80") : ", status/metrics only") +
      ")",
  );
  return confPath;
}

module.exports = {
  renderRoadRunnerYaml,
  provisionRoadRunner,
};
