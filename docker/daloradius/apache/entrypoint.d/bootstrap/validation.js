// validation.js — fail-fast validation before side effects.
const { fs, log } = require("ezx");
const {
  DALORADIUS_ROOT,
  APACHE_BIN,
  DALORADIUS_USERS_PORT,
  DALORADIUS_OPERATORS_PORT,
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASS,
  DB_NAME,
  DB_INIT_SCHEMA,
} = require("./env");

function isValidPort(raw) {
  if (!/^[0-9]+$/.test(String(raw))) return false;
  const n = parseInt(raw, 10);
  return n >= 1 && n <= 65535;
}

// detectLayout — identify daloRADIUS v2 (app/common/includes) vs v1 (library/).
function detectLayout() {
  if (fs.exists(DALORADIUS_ROOT + "/app/common/includes")) {
    return {
      version: "v2",
      configPath: DALORADIUS_ROOT + "/app/common/includes/daloradius.conf.php",
      samplePath: DALORADIUS_ROOT + "/app/common/includes/daloradius.conf.php.sample",
      operatorsRoot: DALORADIUS_ROOT + "/app/operators",
      usersRoot: DALORADIUS_ROOT + "/app/users",
    };
  }
  if (fs.exists(DALORADIUS_ROOT + "/library/daloradius.conf.php.sample")) {
    return {
      version: "v1",
      configPath: DALORADIUS_ROOT + "/library/daloradius.conf.php",
      samplePath: DALORADIUS_ROOT + "/library/daloradius.conf.php.sample",
      operatorsRoot: DALORADIUS_ROOT,
      usersRoot: DALORADIUS_ROOT,
    };
  }
  return null;
}

function validateEnvironment() {
  let failed = false;
  const fail = (msg) => {
    log.error(msg);
    failed = true;
  };

  if (!isValidPort(DALORADIUS_USERS_PORT)) {
    fail("Invalid DALORADIUS_USERS_PORT: " + DALORADIUS_USERS_PORT);
  }
  if (!isValidPort(DALORADIUS_OPERATORS_PORT)) {
    fail("Invalid DALORADIUS_OPERATORS_PORT: " + DALORADIUS_OPERATORS_PORT);
  }
  if (DALORADIUS_USERS_PORT === DALORADIUS_OPERATORS_PORT) {
    fail("DALORADIUS_USERS_PORT and DALORADIUS_OPERATORS_PORT must differ");
  }

  const missingDb = [];
  if (!DB_HOST) missingDb.push("MYSQL_HOST");
  if (!DB_USER) missingDb.push("MYSQL_USER");
  if (!DB_PASS) missingDb.push("MYSQL_PASSWORD");
  if (!DB_NAME) missingDb.push("MYSQL_DATABASE");
  if (missingDb.length > 0) {
    fail("Missing required database environment variables: " + missingDb.join(", "));
  }
  if (!isValidPort(DB_PORT)) {
    fail("Invalid MYSQL_PORT: " + DB_PORT);
  }

  if (DB_INIT_SCHEMA && !fs.which("mariadb") && !fs.which("mysql")) {
    fail("MariaDB/MySQL client binary (mariadb or mysql) not found");
  }

  if (!fs.exists(APACHE_BIN)) {
    fail("Apache httpd binary not found at " + APACHE_BIN);
  }
  if (!detectLayout()) {
    fail("Could not detect daloRADIUS layout under " + DALORADIUS_ROOT);
  }

  return !failed;
}

module.exports = {
  validateEnvironment,
  detectLayout,
};
