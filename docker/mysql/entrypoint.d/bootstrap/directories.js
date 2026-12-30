// directories.js — create and secure normalized MySQL directories.
const { fs } = require("ezx");
const {
	MYSQL_DATA_DIR,
	MYSQL_CONFIG_DIR,
	MYSQL_LOG_DIR,
	MYSQL_RUN_DIR,
	MYSQL_BACKUP_DIR,
	MYSQL_SSL_ENABLE,
	MYSQL_SSL_CERT_DIR,
} = require("./env");

const OWNER = "mysql:mysql";

function setupDirectories() {
	for (const d of [MYSQL_DATA_DIR, MYSQL_CONFIG_DIR, MYSQL_LOG_DIR, MYSQL_RUN_DIR, MYSQL_BACKUP_DIR]) {
		fs.ensureDir(d, { mode: 0o755 });
		fs.chmod(d, 0o755);
		fs.chownRecursive(d, OWNER);
	}

	if (MYSQL_SSL_ENABLE) {
		fs.ensureDir(MYSQL_SSL_CERT_DIR, { mode: 0o700 });
		fs.chmod(MYSQL_SSL_CERT_DIR, 0o700);
		fs.chown(MYSQL_SSL_CERT_DIR, OWNER);
	}
}

module.exports = { setupDirectories };
