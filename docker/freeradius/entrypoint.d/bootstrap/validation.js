// validation.js — fail-fast environment, binary, and security validation.
const { fs, log } = require("ezx");
const {
  RADIUSD_BIN,
  RADTEST_BIN,
  RADDB_DEFAULTS_DIR,
  RADIUS_AUTH_PORT,
  RADIUS_ACCT_PORT,
  RADIUS_STATUS_PORT,
  RADIUS_TIMEOUT,
  RADIUS_MAX_REQUEST,
  RADIUS_MAX_ATTRIBUTES,
  RADIUS_AUTH_TYPE,
  RADIUS_DEFAULT_SECRET,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
  DB_ENABLE,
  DB_TYPE,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASS,
  DB_POOL_MAX,
  LDAP_ENABLE,
  LDAP_SERVER,
  LDAP_PORT,
  LDAP_BASE_DN,
} = require("./env");

const VALID_AUTH_TYPES = ["files", "sql", "ldap", "pam"];
const VALID_DB_TYPES = ["mysql", "mariadb", "postgresql", "postgres"];

function isValidPort(raw) {
  if (!/^[0-9]+$/.test(String(raw))) return false;
  const n = parseInt(raw, 10);
  return n >= 1 && n <= 65535;
}

function isPositiveInt(raw) {
  if (!/^[0-9]+$/.test(String(raw))) return false;
  return parseInt(raw, 10) >= 1;
}

function isPostgresType(t) {
  return t === "postgresql" || t === "postgres";
}

function warnSecurityDefaults() {
  if (RADIUS_DEFAULT_SECRET === "secret") {
    log.warn("Using default RADIUS_DEFAULT_SECRET 'secret'; change it in production");
  } else if (RADIUS_DEFAULT_SECRET === "testing123") {
    log.warn("Using well-known RADIUS_DEFAULT_SECRET 'testing123'; change it immediately");
  } else if (RADIUS_DEFAULT_SECRET.length < 8) {
    log.warn("RADIUS_DEFAULT_SECRET is shorter than 8 characters");
  }

  if (
    (RADIUS_AUTH_TYPE === "files" || RADIUS_AUTH_TYPE === "sql") &&
    FREERADIUS_USER_NAME === "admin" &&
    FREERADIUS_USER_PASSWORD === "admin"
  ) {
    log.warn("Using default credentials (admin/admin); change FREERADIUS_USER_PASSWORD in production");
  }
}

function validateEnvironment() {
  let failed = false;
  const fail = (msg) => {
    log.error(msg);
    failed = true;
  };

  if (!isValidPort(RADIUS_AUTH_PORT)) {
    fail("Invalid RADIUS_AUTH_PORT: " + RADIUS_AUTH_PORT);
  }
  if (!isValidPort(RADIUS_ACCT_PORT)) {
    fail("Invalid RADIUS_ACCT_PORT: " + RADIUS_ACCT_PORT);
  }
  if (RADIUS_STATUS_PORT && !isValidPort(RADIUS_STATUS_PORT)) {
    fail("Invalid RADIUS_STATUS_PORT: " + RADIUS_STATUS_PORT);
  }
  if (!isPositiveInt(RADIUS_TIMEOUT)) {
    fail("Invalid RADIUS_TIMEOUT: " + RADIUS_TIMEOUT);
  }
  if (!isPositiveInt(RADIUS_MAX_REQUEST)) {
    fail("Invalid RADIUS_MAX_REQUEST: " + RADIUS_MAX_REQUEST);
  }
  if (!isPositiveInt(RADIUS_MAX_ATTRIBUTES)) {
    fail("Invalid RADIUS_MAX_ATTRIBUTES: " + RADIUS_MAX_ATTRIBUTES);
  }

  if (!VALID_AUTH_TYPES.includes(RADIUS_AUTH_TYPE)) {
    fail(
      "Invalid RADIUS_AUTH_TYPE: " +
        RADIUS_AUTH_TYPE +
        " (valid: " +
        VALID_AUTH_TYPES.join(", ") +
        ")",
    );
  }

  if (RADIUS_AUTH_TYPE === "sql" && !DB_ENABLE) {
    fail("RADIUS_AUTH_TYPE is 'sql' but DB_ENABLE is not true");
  }
  if (RADIUS_AUTH_TYPE === "ldap" && !LDAP_ENABLE) {
    fail("RADIUS_AUTH_TYPE is 'ldap' but LDAP_ENABLE is not true");
  }

  if (DB_ENABLE) {
    if (!VALID_DB_TYPES.includes(DB_TYPE)) {
      fail("Invalid DB_TYPE: " + DB_TYPE + " (valid: " + VALID_DB_TYPES.join(", ") + ")");
    }
    if (!isValidPort(DB_PORT)) {
      fail("Invalid DB_PORT: " + DB_PORT);
    }
    if (!isPositiveInt(DB_POOL_MAX)) {
      fail("Invalid DB_POOL_MAX: " + DB_POOL_MAX);
    }
    const missingDb = [];
    if (!DB_HOST) missingDb.push("DB_HOST");
    if (!DB_NAME) missingDb.push("DB_NAME");
    if (!DB_USER) missingDb.push("DB_USER");
    if (!DB_PASS) missingDb.push("DB_PASS");
    if (missingDb.length > 0) {
      fail("DB_ENABLE is true but missing required variables: " + missingDb.join(", "));
    }
    if (isPostgresType(DB_TYPE)) {
      if (!fs.which("psql") || !fs.which("pg_isready")) {
        fail("PostgreSQL client tools (psql, pg_isready) not found");
      }
    } else if (!fs.which("mariadb") && !fs.which("mysql")) {
      fail("MariaDB/MySQL client binary (mariadb or mysql) not found");
    }
  }

  if (LDAP_ENABLE) {
    if (!isValidPort(LDAP_PORT)) {
      fail("Invalid LDAP_PORT: " + LDAP_PORT);
    }
    const missingLdap = [];
    if (!LDAP_SERVER) missingLdap.push("LDAP_SERVER");
    if (!LDAP_BASE_DN) missingLdap.push("LDAP_BASE_DN");
    if (missingLdap.length > 0) {
      fail("LDAP_ENABLE is true but missing required variables: " + missingLdap.join(", "));
    }
  }

  if (!fs.exists(RADIUSD_BIN)) {
    fail("radiusd binary not found at " + RADIUSD_BIN);
  }
  if (!fs.exists(RADTEST_BIN)) {
    fail("radtest binary not found at " + RADTEST_BIN);
  }
  if (!fs.exists(RADDB_DEFAULTS_DIR + "/radiusd.conf")) {
    fail("Default FreeRADIUS config seed not found at " + RADDB_DEFAULTS_DIR);
  }

  warnSecurityDefaults();
  return !failed;
}

module.exports = {
  validateEnvironment,
  isPostgresType,
  VALID_AUTH_TYPES,
  VALID_DB_TYPES,
};
