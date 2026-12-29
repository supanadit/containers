// phpini.js — shared PHP runtime configuration for php-apache and child images.
//
// Supports PHP 8.3/8.4 (where OPcache is a loadable zend_extension=opcache.so)
// and PHP 8.5+ (where OPcache is built directly into the binary and loading
// opcache.so emits a startup warning). Optional prebuilt PECL extensions
// (redis, memcached, imagick) are toggled via /usr/local/etc/php/conf.d/.
const { editor, fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("./fs");

const DEFAULT_PHP_INI = "/usr/local/lib/php.ini";
const DEFAULT_CONF_D = "/usr/local/etc/php/conf.d";
const DEFAULT_EXTENSION_DIR = "/usr/local/lib/php/extension-dir";

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// upsertSetting — set "key = value" in php.ini (replace matching active or
// commented line, else append).
function upsertSetting(phpIni, key, value) {
  const ed = editor.open(phpIni);
  const pattern = "^\\s*;?\\s*" + escapeRegExp(key) + "\\s*=.*";
  ed.upsert(pattern, key + " = " + value);
}

// hasSharedOpcache — true on PHP <= 8.4 where opcache.so is built as a shared
// Zend extension; false on PHP 8.5+ where OPcache is compiled into core.
function hasSharedOpcache(extensionDir) {
  const dir = extensionDir || DEFAULT_EXTENSION_DIR;
  return fs.exists(dir + "/opcache.so");
}

function normalizeList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((s) => String(s).trim()).filter(Boolean);
  }
  return String(value)
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// provisionExtensions — manage /usr/local/etc/php/conf.d/90-extensions.ini from
// a list of prebuilt shared extension names (e.g. ["redis", "memcached", "imagick"]).
function provisionExtensions(opts) {
  const confDir = opts.confDir || DEFAULT_CONF_D;
  const extensionDir = opts.extensionDir || DEFAULT_EXTENSION_DIR;
  const owner = opts.owner || "www-data:www-data";
  const filePath = confDir + "/90-extensions.ini";
  const requested = normalizeList(opts.extensions);

  if (requested.length === 0) {
    if (fs.exists(filePath)) {
      try {
        fs.remove(filePath);
      } catch (e) {
        log.warn("could not remove " + filePath + ": " + e.message);
      }
    }
    return;
  }

  fs.ensureDir(confDir, { mode: 0o755 });
  const lines = [
    "; Managed by ezx bootstrap — enabled optional PHP extensions",
  ];
  const seen = new Set();
  for (const raw of requested) {
    const name = raw.replace(/\.so$/, "");
    if (seen.has(name)) continue;
    seen.add(name);

    const soPath = extensionDir + "/" + name + ".so";
    if (!fs.exists(soPath)) {
      log.warn("PHP extension '" + name + "' not found at " + soPath + ", skipping");
      continue;
    }
    lines.push("extension=" + name + ".so");
  }
  lines.push("");

  fs.write(filePath, lines.join("\n"), { mode: 0o644 });
  chownBestEffort(filePath, owner, false);
  chmodBestEffort(filePath, 0o644);
  log.info("Enabled PHP extensions: " + Array.from(seen).join(", "));
}

// provisionPhpIni — apply PHP limits, timezone, OPcache, and optional extensions.
function provisionPhpIni(opts) {
  const phpIni = opts.phpIni || DEFAULT_PHP_INI;
  const extensionDir = opts.extensionDir || DEFAULT_EXTENSION_DIR;
  const owner = opts.owner || "www-data:www-data";

  if (!fs.exists(phpIni)) {
    log.warn("php.ini not found at " + phpIni + ", skipping PHP configuration");
    return;
  }

  const scalars = [
    ["memory_limit", opts.memoryLimit],
    ["upload_max_filesize", opts.uploadMaxFilesize],
    ["post_max_size", opts.postMaxSize],
    ["max_execution_time", opts.maxExecutionTime],
    ["max_input_time", opts.maxInputTime],
    ["date.timezone", opts.timezone],
  ];
  for (const [key, value] of scalars) {
    if (value) {
      log.info("Setting PHP " + key + ": " + value);
      upsertSetting(phpIni, key, value);
    }
  }

  if (opts.exposePhp === false) {
    upsertSetting(phpIni, "expose_php", "Off");
  }

  const ed = editor.open(phpIni);
  const sharedOpcache = hasSharedOpcache(extensionDir);
  const opcacheEnable = opts.opcacheEnable !== false;

  if (!opcacheEnable) {
    log.info("Disabling PHP OPcache");
    ed.remove("^\\s*;?\\s*zend_extension\\s*=.*opcache");
    if (sharedOpcache) {
      ed.ensure("; zend_extension=opcache.so");
    }
    ed.upsert("^\\s*;?\\s*opcache\\.enable\\s*=.*", "opcache.enable = 0");
  } else {
    log.info("Enabling PHP OPcache" + (sharedOpcache ? " (shared zend_extension)" : " (built-in)"));
    if (sharedOpcache) {
      ed.remove("^\\s*;\\s*zend_extension\\s*=.*opcache");
      ed.ensure("zend_extension=opcache.so");
    } else {
      // PHP 8.5+ compiles OPcache into core; any zend_extension=opcache.so line
      // produces a startup warning.
      ed.remove("^\\s*;?\\s*zend_extension\\s*=.*opcache");
    }
    ed.upsert("^\\s*;?\\s*opcache\\.enable\\s*=.*", "opcache.enable = 1");
    if (opts.opcacheMemory) {
      upsertSetting(phpIni, "opcache.memory_consumption", opts.opcacheMemory);
    }
    if (opts.opcacheMaxAcceleratedFiles) {
      upsertSetting(phpIni, "opcache.max_accelerated_files", opts.opcacheMaxAcceleratedFiles);
    }
  }

  chownBestEffort(phpIni, owner, false);
  chmodBestEffort(phpIni, 0o644);

  if (opts.extensions !== undefined) {
    provisionExtensions({
      confDir: opts.confDir,
      extensionDir,
      extensions: opts.extensions,
      owner,
    });
  }
}

module.exports = {
  DEFAULT_PHP_INI,
  DEFAULT_CONF_D,
  DEFAULT_EXTENSION_DIR,
  upsertSetting,
  hasSharedOpcache,
  provisionExtensions,
  provisionPhpIni,
};
