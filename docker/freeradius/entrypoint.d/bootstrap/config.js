// config.js — generate and patch FreeRADIUS configuration under
// /opt/containers/config/raddb using ezx's editor and fs APIs (no shell/sed).
//
// Supports all four auth backends:
//   - files  (mods-config/files/authorize, plus legacy users symlink)
//   - sql    (mods-available/sql, mysql/mariadb & postgresql dialects)
//   - ldap   (mods-available/ldap, optional StartTLS)
//   - pam    (mods-available/pam)
const { editor, fs, log } = require("ezx");
const {
  DATA_DIR,
  LOG_DIR,
  RUN_DIR,
  RADDB_DIR,
  RADACCT_DIR,
  RADIUS_PREFIX,
  RADIUS_LISTEN_ADDR,
  RADIUS_AUTH_PORT,
  RADIUS_ACCT_PORT,
  RADIUS_STATUS_PORT,
  RADIUS_STATUS_SECRET,
  RADIUS_TIMEOUT,
  RADIUS_MAX_REQUEST,
  RADIUS_MAX_ATTRIBUTES,
  RADIUS_DEFAULT_SECRET,
  RADIUS_CLIENTS,
  RADIUS_CLIENT_NETWORK,
  RADIUS_AUTH_TYPE,
  FREERADIUS_USER_NAME,
  FREERADIUS_USER_PASSWORD,
  RADIUS_USERS,
  DB_ENABLE,
  DB_TYPE,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASS,
  DB_DIALECT,
  DB_POOL_MAX,
  LDAP_ENABLE,
  LDAP_SERVER,
  LDAP_PORT,
  LDAP_IDENTITY,
  LDAP_PASSWORD,
  LDAP_BASE_DN,
  LDAP_USER_FILTER,
  LDAP_GROUP_FILTER,
  LDAP_GROUP_NAME_ATTR,
  LDAP_GROUP_MEMBERSHIP_ATTR,
  LDAP_START_TLS,
} = require("./env");
const { isPostgresType } = require("./validation");
const { chmodBestEffort, chownBestEffort, OWNER } = require("./directories");

function escapeDoubleQuoted(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function sanitizeClientName(raw) {
  return String(raw).replace(/[^a-zA-Z0-9._-]/g, "_");
}

function ensureSymlink(target, linkPath) {
  try {
    const current = fs.realpath(linkPath);
    const resolvedTarget = fs.realpath(target);
    if (current === resolvedTarget) return;
  } catch (e) {
    // symlink does not exist or is dangling
  }
  try {
    fs.remove(linkPath);
  } catch (e) {
    // ignore if absent
  }
  fs.symlink(target, linkPath);
}

function setSecretFilePerms(path) {
  chownBestEffort(path);
  chmodBestEffort(path, 0o640);
}

function writeManagedFile(path, content, mode) {
  fs.write(path, content, { mode: mode || 0o640, owner: OWNER });
  chownBestEffort(path);
  chmodBestEffort(path, mode || 0o640);
}

// updateRadiusdConf — point FreeRADIUS directories at /opt/containers/* and
// apply request/security tuning without wiping stock modules/policy includes.
function updateRadiusdConf() {
  const confPath = RADDB_DIR + "/radiusd.conf";
  const ed = editor.open(confPath);

  ed.line("^\\s*prefix\\s*=", "prefix = " + RADIUS_PREFIX);
  ed.line("^\\s*logdir\\s*=", "logdir = " + LOG_DIR);
  ed.line("^\\s*raddbdir\\s*=", "raddbdir = " + RADDB_DIR);
  ed.line("^\\s*radacctdir\\s*=", "radacctdir = " + RADACCT_DIR);
  ed.line("^\\s*run_dir\\s*=", "run_dir = " + RUN_DIR);
  ed.line("^\\s*db_dir\\s*=", "db_dir = " + DATA_DIR);
  ed.line("^\\s*pidfile\\s*=", "pidfile = " + RUN_DIR + "/radiusd.pid");
  ed.line("^\\s*max_requests\\s*=", "max_requests = " + RADIUS_MAX_REQUEST);
  ed.line("^\\s*max_request_time\\s*=", "max_request_time = " + RADIUS_TIMEOUT);
  ed.line("^\\s*max_attributes\\s*=", "\tmax_attributes = " + RADIUS_MAX_ATTRIBUTES);

  // Keep auth logging informative in container logs.
  const logBlock = ed.wrap("log {", "}");
  logBlock.line("^\\s*file\\s*=", "\tfile = " + LOG_DIR + "/radius.log");
  logBlock.line("^\\s*auth\\s*=", "\tauth = yes");

  setSecretFilePerms(confPath);
}

// generateClientsConf — write clients.conf deterministically so localhost
// entries are never duplicated across restarts.
function generateClientsConf() {
  const clientsPath = RADDB_DIR + "/clients.conf";
  const lines = [
    "# Managed by ezx bootstrap — edit via RADIUS_DEFAULT_SECRET / RADIUS_CLIENT_NETWORK / RADIUS_CLIENTS",
    "",
    "client localhost {",
    "\tipaddr = 127.0.0.1",
    '\tsecret = "' + escapeDoubleQuoted(RADIUS_DEFAULT_SECRET) + '"',
    "\trequire_message_authenticator = no",
    "}",
    "",
    "client localhost_ipv6 {",
    "\tipv6addr = ::1",
    '\tsecret = "' + escapeDoubleQuoted(RADIUS_DEFAULT_SECRET) + '"',
    "\trequire_message_authenticator = no",
    "}",
  ];

  if (RADIUS_CLIENT_NETWORK) {
    const idx = RADIUS_CLIENT_NETWORK.indexOf(":");
    const network = idx >= 0 ? RADIUS_CLIENT_NETWORK.slice(0, idx) : RADIUS_CLIENT_NETWORK;
    const secret = idx >= 0 ? RADIUS_CLIENT_NETWORK.slice(idx + 1) : RADIUS_DEFAULT_SECRET;
    lines.push(
      "",
      "client " + sanitizeClientName(network) + " {",
      "\tipaddr = " + network.trim(),
      '\tsecret = "' + escapeDoubleQuoted(secret) + '"',
      "}",
    );
  }

  if (RADIUS_CLIENTS) {
    const entries = RADIUS_CLIENTS.split(",");
    for (const rawEntry of entries) {
      const entry = rawEntry.trim();
      if (!entry) continue;
      const parts = entry.split(":");
      if (parts.length >= 3) {
        const name = sanitizeClientName(parts[0].trim());
        const ip = parts[1].trim();
        const secret = parts.slice(2).join(":");
        lines.push(
          "",
          "client " + name + " {",
          "\tipaddr = " + ip,
          '\tsecret = "' + escapeDoubleQuoted(secret) + '"',
          "}",
        );
      } else if (parts.length === 2) {
        const ip = parts[0].trim();
        const secret = parts[1];
        lines.push(
          "",
          "client " + sanitizeClientName(ip) + " {",
          "\tipaddr = " + ip,
          '\tsecret = "' + escapeDoubleQuoted(secret) + '"',
          "}",
        );
      }
    }
  }

  lines.push("");
  writeManagedFile(clientsPath, lines.join("\n"), 0o640);
  log.info("Generated clients.conf");
}

// updateListenBlocks — update auth/acct listen address & port inside a site file.
function updateListenBlocks(sitePath) {
  if (!fs.exists(sitePath)) return;
  const ed = editor.open(sitePath);
  const content = ed.read();
  const lines = content.split("\n");

  let inListen = false;
  let depth = 0;
  let listenType = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inListen && /^\s*listen\s*\{/.test(line)) {
      inListen = true;
      depth = 1;
      listenType = "";
      continue;
    }
    if (!inListen) continue;

    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;

    const typeMatch = /^\s*type\s*=\s*(auth|acct)\b/.exec(line);
    if (typeMatch && depth === 1) {
      listenType = typeMatch[1];
    }

    if (depth === 1 && (listenType === "auth" || listenType === "acct")) {
      if (/^\s*ipaddr\s*=/.test(line)) {
        lines[i] = "\tipaddr = " + RADIUS_LISTEN_ADDR;
      } else if (/^\s*port\s*=/.test(line)) {
        lines[i] = "\tport = " + (listenType === "auth" ? RADIUS_AUTH_PORT : RADIUS_ACCT_PORT);
      }
    }

    depth += opens - closes;
    if (depth <= 0) {
      inListen = false;
      listenType = "";
      depth = 0;
    }
  }

  ed.replace(lines.join("\n"));
}

// configureStatusServer — enable FreeRADIUS's Status-Server listener when
// RADIUS_STATUS_PORT is configured.
function configureStatusServer() {
  const avail = RADDB_DIR + "/sites-available/status";
  const enabled = RADDB_DIR + "/sites-enabled/status";
  if (!RADIUS_STATUS_PORT || !fs.exists(avail)) {
    return;
  }

  const lines = [
    "# Managed by ezx bootstrap — Status-Server virtual server",
    "server status {",
    "\tlisten {",
    "\t\ttype = status",
    "\t\tipaddr = 127.0.0.1",
    "\t\tport = " + RADIUS_STATUS_PORT,
    "\t\tclients = admin",
    "\t}",
    "\tclients admin {",
    "\t\tclient localhost_admin {",
    "\t\t\tipaddr = 127.0.0.1",
    '\t\t\tsecret = "' + escapeDoubleQuoted(RADIUS_STATUS_SECRET) + '"',
    "\t\t}",
    "\t}",
    "\tauthorize {",
    "\t\tok",
    "\t\tAutz-Type Status-Server {",
    "\t\t\tok",
    "\t\t}",
    "\t}",
    "}",
    "",
  ];
  writeManagedFile(avail, lines.join("\n"), 0o640);
  ensureSymlink("../sites-available/status", enabled);
  log.info("Enabled Status-Server listener on 127.0.0.1:" + RADIUS_STATUS_PORT);
}

// enableModuleInSiteSection — uncomment or insert a module invocation inside a
// named top-level section (e.g. authorize, accounting, session, post-auth) of a
// FreeRADIUS virtual server file. Idempotent across restarts.
function enableModuleInSiteSection(sitePath, sectionName, modName) {
  if (!fs.exists(sitePath)) return;
  const ed = editor.open(sitePath);
  const lines = ed.read().split("\n");

  const sectionRe = new RegExp("^\\s*" + sectionName + "\\s*\\{");
  const uncommentedRe = new RegExp("^\\s*-?" + modName + "\\b");
  const commentedRe = new RegExp("^\\s*#\\s*(-?" + modName + ")\\b");

  let inSection = false;
  let depth = 0;
  let sectionStart = -1;
  let foundActive = false;
  let commentedIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inSection && sectionRe.test(line)) {
      inSection = true;
      depth = 1;
      sectionStart = i;
      continue;
    }
    if (!inSection) continue;

    if (depth === 1) {
      if (uncommentedRe.test(line)) {
        foundActive = true;
      } else if (commentedIdx === -1 && commentedRe.test(line)) {
        commentedIdx = i;
      }
    }

    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    depth += opens - closes;

    if (depth <= 0) {
      if (!foundActive) {
        if (commentedIdx !== -1) {
          lines[commentedIdx] = lines[commentedIdx].replace(/^(\s*)#\s*/, "$1");
        } else if (sectionStart !== -1) {
          lines.splice(sectionStart + 1, 0, "\t" + modName);
        }
      }
      break;
    }
  }

  ed.replace(lines.join("\n"));
}

// enableAuthTypeBlock — uncomment an Auth-Type LDAP/PAM stanza in authenticate { }.
function enableAuthTypeBlock(sitePath, authTypeName, modName) {
  if (!fs.exists(sitePath)) return;
  const ed = editor.open(sitePath);
  const content = ed.read();

  const activeRe = new RegExp("^\\s*Auth-Type\\s+" + authTypeName + "\\s*\\{", "m");
  if (activeRe.test(content)) {
    return;
  }

  const lines = content.split("\n");
  const startRe = new RegExp("^\\s*#\\s*Auth-Type\\s+" + authTypeName + "\\s*\\{");
  let uncommented = false;
  for (let i = 0; i < lines.length; i++) {
    if (startRe.test(lines[i])) {
      for (let j = i; j < lines.length; j++) {
        lines[j] = lines[j].replace(/^(\s*)#\s?/, "$1");
        if (/\}/.test(lines[j])) {
          uncommented = true;
          break;
        }
      }
      break;
    }
  }

  if (!uncommented) {
    // Insert a minimal Auth-Type block directly inside authenticate { }.
    for (let i = 0; i < lines.length; i++) {
      if (/^\s*authenticate\s*\{/.test(lines[i])) {
        lines.splice(
          i + 1,
          0,
          "\tAuth-Type " + authTypeName + " {",
          "\t\t" + modName,
          "\t}",
        );
        break;
      }
    }
  }

  ed.replace(lines.join("\n"));
}

// generateSqlConfig — write FreeRADIUS 3.2 rlm_sql module config and enable it.
function generateSqlConfig() {
  if (!DB_ENABLE) return;

  const isPg = isPostgresType(DB_TYPE);
  const driver = isPg ? "rlm_sql_postgresql" : "rlm_sql_mysql";
  const dialect = DB_DIALECT || (isPg ? "postgresql" : "mysql");

  const sqlPath = RADDB_DIR + "/mods-available/sql";
  const lines = [
    "# Managed by ezx bootstrap — SQL module configuration",
    "sql {",
    '\tdriver = "' + driver + '"',
    '\tdialect = "' + dialect + '"',
    "",
    '\tserver = "' + escapeDoubleQuoted(DB_HOST) + '"',
    "\tport = " + DB_PORT,
    '\tlogin = "' + escapeDoubleQuoted(DB_USER) + '"',
    '\tpassword = "' + escapeDoubleQuoted(DB_PASS) + '"',
    "",
    '\tradius_db = "' + escapeDoubleQuoted(DB_NAME) + '"',
    "",
    '\tacct_table1 = "radacct"',
    '\tacct_table2 = "radacct"',
    '\tpostauth_table = "radpostauth"',
    '\tauthcheck_table = "radcheck"',
    '\tgroupcheck_table = "radgroupcheck"',
    '\tauthreply_table = "radreply"',
    '\tgroupreply_table = "radgroupreply"',
    '\tusergroup_table = "radusergroup"',
    '\tclient_table = "nas"',
    "",
    "\tread_groups = yes",
    "\tread_profiles = yes",
    "\tread_clients = yes",
    "\tdelete_stale_sessions = yes",
    "",
    "\tpool {",
    "\t\tstart = 5",
    "\t\tmin = 3",
    "\t\tmax = " + DB_POOL_MAX,
    "\t\tspare = 3",
    "\t\tuses = 0",
    "\t\tretry_delay = 30",
    "\t\tlifetime = 0",
    "\t\tidle_timeout = 60",
    "\t}",
    "",
    "\t$INCLUDE ${modconfdir}/${.:name}/main/${dialect}/queries.conf",
    "}",
    "",
  ];

  writeManagedFile(sqlPath, lines.join("\n"), 0o640);
  ensureSymlink("../mods-available/sql", RADDB_DIR + "/mods-enabled/sql");
  log.info("Configured and enabled SQL module (" + driver + ")");
}

// generateLdapConfig — write FreeRADIUS 3.2 rlm_ldap module config and enable it.
function generateLdapConfig() {
  if (!LDAP_ENABLE) return;

  const ldapPath = RADDB_DIR + "/mods-available/ldap";
  const lines = [
    "# Managed by ezx bootstrap — LDAP module configuration",
    "ldap {",
    '\tserver = "' + escapeDoubleQuoted(LDAP_SERVER) + '"',
    "\tport = " + LDAP_PORT,
  ];
  if (LDAP_IDENTITY) {
    lines.push('\tidentity = "' + escapeDoubleQuoted(LDAP_IDENTITY) + '"');
  }
  if (LDAP_PASSWORD) {
    lines.push('\tpassword = "' + escapeDoubleQuoted(LDAP_PASSWORD) + '"');
  }
  lines.push(
    '\tbase_dn = "' + escapeDoubleQuoted(LDAP_BASE_DN) + '"',
    "",
    "\tuser {",
    '\t\tbase_dn = "${..base_dn}"',
    '\t\tfilter = "' + escapeDoubleQuoted(LDAP_USER_FILTER) + '"',
    "\t}",
    "",
    "\tgroup {",
    '\t\tbase_dn = "${..base_dn}"',
    '\t\tfilter = "' + escapeDoubleQuoted(LDAP_GROUP_FILTER) + '"',
    "\t\tname_attribute = " + LDAP_GROUP_NAME_ATTR,
    '\t\tmembership_attribute = "' + escapeDoubleQuoted(LDAP_GROUP_MEMBERSHIP_ATTR) + '"',
    "\t}",
    "",
    "\toptions {",
    "\t\tchase_referrals = yes",
    "\t\trebind = yes",
    "\t\tres_timeout = 10",
    "\t\tsrv_timelimit = 3",
    "\t\tnet_timeout = 1",
    "\t\tidle = 60",
    "\t\tprobes = 3",
    "\t\tinterval = 3",
    "\t\tldap_debug = 0x0028",
    "\t}",
    "",
    "\ttls {",
    "\t\tstart_tls = " + (LDAP_START_TLS ? "yes" : "no"),
    "\t}",
    "",
    "\tpool {",
    "\t\tstart = 5",
    "\t\tmin = 3",
    "\t\tmax = 20",
    "\t\tspare = 3",
    "\t\tuses = 0",
    "\t\tretry_delay = 30",
    "\t\tlifetime = 0",
    "\t\tidle_timeout = 60",
    "\t}",
    "}",
    "",
  );

  writeManagedFile(ldapPath, lines.join("\n"), 0o640);
  ensureSymlink("../mods-available/ldap", RADDB_DIR + "/mods-enabled/ldap");
  log.info("Configured and enabled LDAP module");
}

// configurePamModule — enable FreeRADIUS's PAM module in mods-enabled/pam.
function configurePamModule() {
  const avail = RADDB_DIR + "/mods-available/pam";
  if (!fs.exists(avail)) {
    log.warn("PAM module config not found at " + avail);
    return;
  }
  ensureSymlink("../mods-available/pam", RADDB_DIR + "/mods-enabled/pam");
  log.info("Enabled PAM module");
}

// configureFileUsers — seed default and RADIUS_USERS entries in authorize file
// inside a managed section so restarts stay idempotent.
function configureFileUsers() {
  const authorizePath = RADDB_DIR + "/mods-config/files/authorize";
  const ed = editor.open(authorizePath);
  const section = ed.sectionNamed("container-users", "# BEGIN CONTAINER USERS", "# END CONTAINER USERS");
  section.reset();

  const seen = new Set();
  const addUser = (username, password) => {
    if (!username || seen.has(username)) return;
    seen.add(username);
    section.ensure(username + ' Cleartext-Password := "' + escapeDoubleQuoted(password) + '"');
  };

  if (RADIUS_AUTH_TYPE === "files") {
    addUser(FREERADIUS_USER_NAME, FREERADIUS_USER_PASSWORD);
  }

  if (RADIUS_USERS) {
    for (const rawEntry of RADIUS_USERS.split(",")) {
      const entry = rawEntry.trim();
      if (!entry) continue;
      const idx = entry.indexOf(":");
      if (idx <= 0) continue;
      addUser(entry.slice(0, idx).trim(), entry.slice(idx + 1));
    }
  }

  setSecretFilePerms(authorizePath);
  log.info("Configured file-based users (" + seen.size + " user(s))");
}

function wireSites() {
  const defaultSite = RADDB_DIR + "/sites-enabled/default";
  const innerTunnel = RADDB_DIR + "/sites-enabled/inner-tunnel";

  updateListenBlocks(defaultSite);
  configureStatusServer();

  if (RADIUS_AUTH_TYPE === "sql" || DB_ENABLE) {
    for (const site of [defaultSite, innerTunnel]) {
      enableModuleInSiteSection(site, "authorize", "sql");
      enableModuleInSiteSection(site, "accounting", "sql");
      enableModuleInSiteSection(site, "session", "sql");
      enableModuleInSiteSection(site, "post-auth", "sql");
    }
  }

  if (RADIUS_AUTH_TYPE === "ldap" || LDAP_ENABLE) {
    for (const site of [defaultSite, innerTunnel]) {
      enableModuleInSiteSection(site, "authorize", "ldap");
      enableAuthTypeBlock(site, "LDAP", "ldap");
    }
  }

  if (RADIUS_AUTH_TYPE === "pam") {
    configurePamModule();
    for (const site of [defaultSite, innerTunnel]) {
      enableModuleInSiteSection(site, "authorize", "pam");
      enableAuthTypeBlock(site, "PAM", "pam");
    }
  }

  for (const site of [defaultSite, innerTunnel]) {
    if (fs.exists(site)) setSecretFilePerms(site);
  }
}

function provisionConfig() {
  updateRadiusdConf();
  generateClientsConf();
  generateSqlConfig();
  generateLdapConfig();
  configureFileUsers();
  wireSites();
}

module.exports = {
  provisionConfig,
  updateRadiusdConf,
  generateClientsConf,
  generateSqlConfig,
  generateLdapConfig,
  configurePamModule,
  configureFileUsers,
  wireSites,
};
