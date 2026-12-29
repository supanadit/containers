// directories.js — create and own the volume-normalized /opt/containers/* tree
// and seed /opt/containers/config/raddb from the immutable image defaults on
// first boot. All chown/chmod operations are best-effort so read-only config
// mounts never abort startup.
const { fs, log } = require("ezx");
const {
  DATA_DIR,
  CONFIG_DIR,
  LOG_DIR,
  RUN_DIR,
  RADIUS_USER,
  RADIUS_GROUP,
  RADDB_DEFAULTS_DIR,
  RADDB_DIR,
  CUSTOM_CONFIG_DIR,
  RADACCT_DIR,
} = require("./env");

const OWNER = RADIUS_USER + ":" + RADIUS_GROUP;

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

function chownRecursiveBestEffort(path) {
  try {
    fs.chownRecursive(path, OWNER);
  } catch (e) {
    log.warn("could not chown -R " + path + " (read-only mount?): " + e.message);
  }
}

function ensureOwned(dir, mode) {
  fs.ensureDir(dir, { mode });
  chmodBestEffort(dir, mode);
  chownBestEffort(dir);
}

function seedRaddb() {
  if (fs.exists(RADDB_DIR + "/radiusd.conf")) {
    return;
  }
  log.info("Seeding " + RADDB_DIR + " from " + RADDB_DEFAULTS_DIR);
  fs.ensureDir(RADDB_DIR, { mode: 0o750 });
  try {
    fs.copyTree(RADDB_DEFAULTS_DIR, RADDB_DIR);
  } catch (e) {
    throw new Error("failed to seed raddb directory: " + e.message);
  }
  chownRecursiveBestEffort(RADDB_DIR);
  chmodBestEffort(RADDB_DIR, 0o750);
}

function copyCustomConfigs() {
  if (!fs.exists(CUSTOM_CONFIG_DIR)) {
    return;
  }
  const files = ["radiusd.conf", "clients.conf", "users", "proxy.conf"];
  for (const file of files) {
    const src = CUSTOM_CONFIG_DIR + "/" + file;
    if (!fs.exists(src)) continue;
    const dest =
      file === "users" ? RADDB_DIR + "/mods-config/files/authorize" : RADDB_DIR + "/" + file;
    try {
      fs.copy(src, dest);
      chownBestEffort(dest);
      chmodBestEffort(dest, 0o640);
      log.info("Applied custom config override: " + file);
    } catch (e) {
      log.warn("could not apply custom config " + file + ": " + e.message);
    }
  }
}

function setupDirectories() {
  for (const dir of [DATA_DIR, CONFIG_DIR, LOG_DIR, RUN_DIR, RADACCT_DIR]) {
    ensureOwned(dir, 0o750);
  }
  seedRaddb();
  for (const sub of ["certs", "sites-available", "sites-enabled", "mods-available", "mods-enabled"]) {
    ensureOwned(RADDB_DIR + "/" + sub, 0o750);
  }
  copyCustomConfigs();
}

module.exports = {
  setupDirectories,
  chmodBestEffort,
  chownBestEffort,
  chownRecursiveBestEffort,
  OWNER,
};
