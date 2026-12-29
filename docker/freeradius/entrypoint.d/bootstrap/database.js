// database.js — wait for the SQL backend, ensure the database exists, import
// FreeRADIUS's shipped schema on first boot, and seed the default user in
// radcheck. Runs only when DB_ENABLE=true and DB_INIT_SCHEMA=true.
//
// Supports MariaDB/MySQL (via mariadb/mysql client + MYSQL_PWD) and PostgreSQL
// (via psql/pg_isready + PGPASSWORD). Passwords are never placed on argv.
const { fs, process, log } = require("ezx");
const {
  RADDB_DIR,
  DB_ENABLE,
  DB_TYPE,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASS,
  DB_INIT_SCHEMA,
  DB_WAIT_ATTEMPTS,
  DB_WAIT_INTERVAL,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
} = require("./env");
const { isPostgresType } = require("./validation");

function sqlEscape(value) {
  return String(value).replace(/'/g, "''");
}

function mysqlClientBin() {
  return fs.which("mariadb") ? "mariadb" : "mysql";
}

function mysqlAdminBin() {
  return fs.which("mariadb-admin") ? "mariadb-admin" : "mysqladmin";
}

function mysqlEnv() {
  return DB_PASS ? ["MYSQL_PWD=" + DB_PASS] : [];
}

function pgEnv() {
  return DB_PASS ? ["PGPASSWORD=" + DB_PASS] : [];
}

function sleepSeconds(sec) {
  process.run({
    process: { binaryPath: "sleep", arguments: [String(sec)] },
  });
}

function waitForDatabase() {
  const isPg = isPostgresType(DB_TYPE);
  log.info("Waiting for " + DB_TYPE + " database at " + DB_HOST + ":" + DB_PORT);

  for (let attempt = 1; attempt <= DB_WAIT_ATTEMPTS; attempt++) {
    const code = isPg
      ? process.run({
          process: {
            binaryPath: "pg_isready",
            arguments: ["-h", DB_HOST, "-p", String(DB_PORT), "-U", DB_USER],
            environment: pgEnv(),
          },
        })
      : process.run({
          process: {
            binaryPath: mysqlAdminBin(),
            arguments: [
              "ping",
              "-h",
              DB_HOST,
              "-P",
              String(DB_PORT),
              "-u",
              DB_USER,
              "--silent",
              "--skip-ssl",
            ],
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

  throw new Error(
    "Database at " + DB_HOST + ":" + DB_PORT + " did not become reachable after " + DB_WAIT_ATTEMPTS + " attempts",
  );
}

function initMysql() {
  const client = mysqlClientBin();
  const baseArgs = ["-h", DB_HOST, "-P", String(DB_PORT), "-u", DB_USER, "--skip-ssl"];
  const envArr = mysqlEnv();

  // Best-effort database creation (may already exist or user may lack CREATE privilege).
  const createCode = process.run({
    process: {
      binaryPath: client,
      arguments: baseArgs.concat(["-e", "CREATE DATABASE IF NOT EXISTS `" + DB_NAME.replace(/`/g, "") + "`;"]),
      environment: envArr,
    },
  });
  if (createCode !== 0) {
    log.warn("Could not ensure database '" + DB_NAME + "' exists (continuing if pre-created)");
  }

  // Import FreeRADIUS's shipped MySQL schema if radcheck table does not exist.
  const tableCheck = process.run({
    process: {
      binaryPath: client,
      arguments: baseArgs.concat([DB_NAME, "-e", "SELECT 1 FROM radcheck LIMIT 1;"]),
      environment: envArr,
    },
  });
  if (tableCheck !== 0) {
    const schemaFile = RADDB_DIR + "/mods-config/sql/main/mysql/schema.sql";
    if (!fs.exists(schemaFile)) {
      throw new Error("FreeRADIUS MySQL schema not found at " + schemaFile);
    }
    log.info("Importing FreeRADIUS MySQL schema from " + schemaFile);
    const importCode = process.run({
      process: {
        binaryPath: client,
        arguments: baseArgs.concat([DB_NAME, "-e", "source " + schemaFile]),
        environment: envArr,
      },
    });
    if (importCode !== 0) {
      throw new Error("Failed to import FreeRADIUS MySQL schema");
    }
  } else {
    log.info("FreeRADIUS SQL schema already present");
  }

  // Seed default user in radcheck if absent.
  const safeUser = sqlEscape(FREERADIUS_USER_NAME);
  const safePass = sqlEscape(FREERADIUS_USER_PASSWORD);
  const checkRes = process.capture({
    process: {
      binaryPath: client,
      arguments: baseArgs.concat([
        DB_NAME,
        "-N",
        "-B",
        "-e",
        "SELECT COUNT(*) FROM radcheck WHERE username='" + safeUser + "' AND attribute='Cleartext-Password';",
      ]),
      environment: envArr,
    },
  });
  const count = checkRes && checkRes.stdout ? parseInt(String(checkRes.stdout).trim(), 10) : 0;
  if (!count) {
    log.info("Inserting default user '" + FREERADIUS_USER_NAME + "' into radcheck");
    const insertCode = process.run({
      process: {
        binaryPath: client,
        arguments: baseArgs.concat([
          DB_NAME,
          "-e",
          "INSERT INTO radcheck (username, attribute, op, value) VALUES ('" +
            safeUser +
            "', 'Cleartext-Password', ':=', '" +
            safePass +
            "');",
        ]),
        environment: envArr,
      },
    });
    if (insertCode !== 0) {
      throw new Error("Failed to insert default RADIUS user into radcheck");
    }
  }
}

function initPostgres() {
  const baseArgs = ["-h", DB_HOST, "-p", String(DB_PORT), "-U", DB_USER, "-d", DB_NAME, "-v", "ON_ERROR_STOP=1"];
  const envArr = pgEnv();

  const tableCheck = process.run({
    process: {
      binaryPath: "psql",
      arguments: baseArgs.concat(["-c", "SELECT 1 FROM radcheck LIMIT 1;"]),
      environment: envArr,
    },
  });
  if (tableCheck !== 0) {
    const schemaFile = RADDB_DIR + "/mods-config/sql/main/postgresql/schema.sql";
    if (!fs.exists(schemaFile)) {
      throw new Error("FreeRADIUS PostgreSQL schema not found at " + schemaFile);
    }
    log.info("Importing FreeRADIUS PostgreSQL schema from " + schemaFile);
    const importCode = process.run({
      process: {
        binaryPath: "psql",
        arguments: baseArgs.concat(["-f", schemaFile]),
        environment: envArr,
      },
    });
    if (importCode !== 0) {
      throw new Error("Failed to import FreeRADIUS PostgreSQL schema");
    }
  } else {
    log.info("FreeRADIUS PostgreSQL schema already present");
  }

  const safeUser = sqlEscape(FREERADIUS_USER_NAME);
  const safePass = sqlEscape(FREERADIUS_USER_PASSWORD);
  const checkRes = process.capture({
    process: {
      binaryPath: "psql",
      arguments: baseArgs.concat([
        "-t",
        "-A",
        "-c",
        "SELECT COUNT(*) FROM radcheck WHERE username='" + safeUser + "' AND attribute='Cleartext-Password';",
      ]),
      environment: envArr,
    },
  });
  const count = checkRes && checkRes.stdout ? parseInt(String(checkRes.stdout).trim(), 10) : 0;
  if (!count) {
    log.info("Inserting default user '" + FREERADIUS_USER_NAME + "' into radcheck");
    const insertCode = process.run({
      process: {
        binaryPath: "psql",
        arguments: baseArgs.concat([
          "-c",
          "INSERT INTO radcheck (username, attribute, op, value) VALUES ('" +
            safeUser +
            "', 'Cleartext-Password', ':=', '" +
            safePass +
            "');",
        ]),
        environment: envArr,
      },
    });
    if (insertCode !== 0) {
      throw new Error("Failed to insert default RADIUS user into radcheck");
    }
  }
}

function initializeDatabase() {
  if (!DB_ENABLE || !DB_INIT_SCHEMA) {
    return;
  }
  waitForDatabase();
  if (isPostgresType(DB_TYPE)) {
    initPostgres();
  } else {
    initMysql();
  }
}

module.exports = {
  initializeDatabase,
};
