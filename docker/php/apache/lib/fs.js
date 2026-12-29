// fs.js — best-effort filesystem helpers shared across php-apache containers.
// Read-only config/volume mounts must never abort container startup.
const { fs, log } = require("ezx");

function chmodBestEffort(path, mode) {
  try {
    fs.chmod(path, mode);
  } catch (e) {
    log.warn("could not chmod " + path + " (read-only mount?): " + e.message);
  }
}

function chownBestEffort(path, owner, recursive) {
  try {
    if (recursive) {
      fs.chownRecursive(path, owner);
    } else {
      fs.chown(path, owner);
    }
  } catch (e) {
    log.warn("could not chown " + path + " (read-only mount?): " + e.message);
  }
}

function ensureOwned(dir, mode, owner) {
  fs.ensureDir(dir, { mode });
  chmodBestEffort(dir, mode);
  chownBestEffort(dir, owner, false);
}

module.exports = {
  chmodBestEffort,
  chownBestEffort,
  ensureOwned,
};
