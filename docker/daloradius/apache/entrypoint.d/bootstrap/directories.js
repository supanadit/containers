// directories.js — ensure /opt/containers/* tree and log/config paths exist
// with www-data ownership (best-effort for read-only mounts).
const { fs, log } = require("ezx");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  APACHE_LOG_DIR,
  APACHE_SITES_ENABLED,
  DALORADIUS_LOG_FILE,
  DALORADIUS_USER,
  DALORADIUS_GROUP,
} = require("./env");

const OWNER = DALORADIUS_USER + ":" + DALORADIUS_GROUP;

function chmodBestEffort(path, mode) {
  try {
    fs.chmod(path, mode);
  } catch (e) {
    log.warn("could not chmod " + path + " (read-only mount?): " + e.message);
  }
}

function chownBestEffort(path) {
  try {
    fs.chown(path, OWNER);
  } catch (e) {
    log.warn("could not chown " + path + " (read-only mount?): " + e.message);
  }
}

function ensureOwned(dir, mode) {
  fs.ensureDir(dir, { mode });
  chmodBestEffort(dir, mode);
  chownBestEffort(dir);
}

function setupDirectories() {
  for (const dir of [DATA_DIR, CONFIG_DIR, LOG_DIR, RUN_DIR, APACHE_LOG_DIR, APACHE_SITES_ENABLED]) {
    ensureOwned(dir, 0o755);
  }
  if (!fs.exists(DALORADIUS_LOG_FILE)) {
    fs.write(DALORADIUS_LOG_FILE, "", { mode: 0o644, owner: OWNER });
  }
  chownBestEffort(DALORADIUS_LOG_FILE);
  chmodBestEffort(DALORADIUS_LOG_FILE, 0o644);
}

module.exports = {
  setupDirectories,
  chmodBestEffort,
  chownBestEffort,
  OWNER,
};
