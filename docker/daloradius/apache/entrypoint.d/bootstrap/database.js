// database.js — wait for MariaDB/MySQL and import FreeRADIUS + daloRADIUS
// schemas on first boot (tracked via /opt/containers/data/.db_init_done).
// Passwords are passed through MYSQL_PWD rather than argv.
const { fs, process, log } = require("ezx");
const {
  DALORADIUS_ROOT,
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASS,
  DB_NAME,
  DB_INIT_SCHEMA,
  DB_INIT_MARKER,
  DB_WAIT_ATTEMPTS,
  DB_WAIT_INTERVAL,
} = require("./env");
const { chmodBestEffort, chownBestEffort, OWNER } = require("./directories");

function mysqlClientBin() {
  return fs.which("mariadb") ? "mariadb" : "mysql";
}

function mysqlAdminBin() {
  return fs.which("mariadb-admin") ? "mariadb-admin" : "mysqladmin";
}

function mysqlEnv() {
  return DB_PASS ? ["MYSQL_PWD=" + DB_PASS] : [];
}

function sleepSeconds(sec) {
  process.run({
    process: { binaryPath: "sleep", arguments: [String(sec)] },
  });
}

function waitForDatabase() {
  log.info("Waiting for MariaDB/MySQL at " + DB_HOST + ":" + DB_PORT);
  for (let attempt = 1; attempt <= DB_WAIT_ATTEMPTS; attempt++) {
    const code = process.run({
      process: {
        binaryPath: mysqlAdminBin(),
        arguments: ["ping", "-h", DB_HOST, "-P", String(DB_PORT), "-u", DB_USER, "--silent", "--skip-ssl"],
        environment: mysqlEnv(),
      },
    });
    if (code === 0) {
      log.info("Database is reachable");
      return;
    }
    if (attempt < DB_WAIT_ATTEMPTS) {
      sleepSeconds(DB_WAIT_INTERVAL);
    }
  }
  throw new Error("Database at " + DB_HOST + ":" + DB_PORT + " did not become reachable");
}

function importSqlIfExists(client, baseArgs, sqlFile, label) {
  if (!fs.exists(sqlFile)) {
    log.warn("Schema file not found, skipping: " + sqlFile);
    return;
  }
  log.info("Importing " + label + " from " + sqlFile);
  const code = process.run({
    process: {
      binaryPath: client,
      arguments: baseArgs.concat([DB_NAME, "-e", "source " + sqlFile]),
      environment: mysqlEnv(),
    },
  });
  if (code !== 0) {
    throw new Error("Failed to import " + label + " from " + sqlFile);
  }
}

function initializeDatabase() {
  if (!DB_INIT_SCHEMA) {
    return;
  }

  waitForDatabase();

  if (fs.exists(DB_INIT_MARKER)) {
    log.info("Database already initialized (" + DB_INIT_MARKER + " exists)");
    return;
  }

  const client = mysqlClientBin();
  const baseArgs = ["-h", DB_HOST, "-P", String(DB_PORT), "-u", DB_USER, "--skip-ssl"];

  // Ensure FreeRADIUS tables exist without clobbering an existing FreeRADIUS DB.
  const radcheckExists =
    process.run({
      process: {
        binaryPath: client,
        arguments: baseArgs.concat([DB_NAME, "-e", "SELECT 1 FROM radcheck LIMIT 1;"]),
        environment: mysqlEnv(),
      },
    }) === 0;

  if (!radcheckExists) {
    importSqlIfExists(
      client,
      baseArgs,
      DALORADIUS_ROOT + "/contrib/db/fr3-mariadb-freeradius.sql",
      "FreeRADIUS schema",
    );
  } else {
    log.info("FreeRADIUS tables already exist, skipping FreeRADIUS schema import");
  }

  const operatorsExists =
    process.run({
      process: {
        binaryPath: client,
        arguments: baseArgs.concat([DB_NAME, "-e", "SELECT 1 FROM operators LIMIT 1;"]),
        environment: mysqlEnv(),
      },
    }) === 0;

  if (!operatorsExists) {
    importSqlIfExists(
      client,
      baseArgs,
      DALORADIUS_ROOT + "/contrib/db/mariadb-daloradius.sql",
      "daloRADIUS schema",
    );
  } else {
    log.info("daloRADIUS operators table already exists, skipping schema import");
  }

  fs.write(DB_INIT_MARKER, new Date().toISOString() + "\n", { mode: 0o644, owner: OWNER });
  chownBestEffort(DB_INIT_MARKER);
  chmodBestEffort(DB_INIT_MARKER, 0o644);
}

module.exports = {
  initializeDatabase,
};
