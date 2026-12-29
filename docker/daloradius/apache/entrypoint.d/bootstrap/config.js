// config.js — persist and configure daloradius.conf.php under
// /opt/containers/config/daloradius.conf.php (no sed; symlinked into the web tree).
const { editor, fs, log } = require("ezx");
const {
  PERSISTED_CONFIG,
  DALORADIUS_LOG_FILE,
  FREERADIUS_VERSION,
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASS,
  DB_NAME,
} = require("./env");
const { chmodBestEffort, chownBestEffort } = require("./directories");

function phpSingleQuote(value) {
  return "'" + String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
}

function setConfigValue(ed, key, value) {
  const pattern = "^\\s*\\$configValues\\['" + key + "'\\]\\s*=.*";
  const line = "$configValues['" + key + "'] = " + phpSingleQuote(value) + ";";
  ed.upsert(pattern, line);
}

function provisionDaloradiusConfig(layout) {
  if (!fs.exists(PERSISTED_CONFIG)) {
    if (!fs.exists(layout.samplePath)) {
      throw new Error("daloRADIUS sample config not found at " + layout.samplePath);
    }
    log.info("Seeding " + PERSISTED_CONFIG + " from " + layout.samplePath);
    fs.copy(layout.samplePath, PERSISTED_CONFIG);
  } else {
    log.info("Using persisted daloRADIUS config at " + PERSISTED_CONFIG);
  }

  const ed = editor.open(PERSISTED_CONFIG, { comment: "//" });
  setConfigValue(ed, "CONFIG_DB_HOST", DB_HOST);
  setConfigValue(ed, "CONFIG_DB_PORT", DB_PORT);
  setConfigValue(ed, "CONFIG_DB_USER", DB_USER);
  setConfigValue(ed, "CONFIG_DB_PASS", DB_PASS);
  setConfigValue(ed, "CONFIG_DB_NAME", DB_NAME);
  setConfigValue(ed, "FREERADIUS_VERSION", FREERADIUS_VERSION);
  setConfigValue(ed, "CONFIG_LOG_FILE", DALORADIUS_LOG_FILE);

  chownBestEffort(PERSISTED_CONFIG);
  chmodBestEffort(PERSISTED_CONFIG, 0o640);

  // Symlink persisted config into the path daloRADIUS expects.
  try {
    const current = fs.realpath(layout.configPath);
    const target = fs.realpath(PERSISTED_CONFIG);
    if (current === target) return;
  } catch (e) {
    // missing or dangling symlink
  }
  try {
    fs.remove(layout.configPath);
  } catch (e) {
    // ignore
  }
  fs.symlink(PERSISTED_CONFIG, layout.configPath);
  log.info("Linked " + layout.configPath + " -> " + PERSISTED_CONFIG);
}

module.exports = {
  provisionDaloradiusConfig,
};
