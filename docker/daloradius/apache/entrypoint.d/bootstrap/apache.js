// apache.js — configure Apache httpd.conf and generate daloRADIUS virtual hosts
// for the users (3080) and operators (4080) portals. All edits are idempotent.
const { editor, fs, log } = require("ezx");
const {
  APACHE_ROOT,
  APACHE_CONF,
  APACHE_SITES_ENABLED,
  APACHE_LOG_DIR,
  APACHE_RUN_USER,
  APACHE_RUN_GROUP,
  DALORADIUS_ROOT,
  DALORADIUS_USER,
  DALORADIUS_GROUP,
  DALORADIUS_USERS_PORT,
  DALORADIUS_OPERATORS_PORT,
  RUN_DIR,
} = require("./env");
const { chmodBestEffort, chownBestEffort, OWNER } = require("./directories");

const MODULES = [
  "mpm_prefork",
  "rewrite",
  "headers",
  "env",
  "mime",
  "dir",
  "authz_core",
  "authz_host",
  "authz_groupfile",
  "authz_user",
  "auth_basic",
  "log_config",
  "setenvif",
  "unixd",
  "ssl",
  "socache_shmcb",
];

function writeVhost(name, port, docRoot, denyParent) {
  const lines = [
    "# Managed by ezx bootstrap — daloRADIUS " + name + " portal",
    "<VirtualHost *:" + port + ">",
    "\tServerAdmin " + name + "@localhost",
    "\tDocumentRoot " + docRoot,
    "",
    "\t<Directory " + docRoot + ">",
    "\t\tOptions -Indexes +FollowSymLinks",
    "\t\tAllowOverride None",
    "\t\tRequire all granted",
    "\t</Directory>",
  ];
  if (denyParent) {
    lines.push(
      "",
      "\t<Directory " + DALORADIUS_ROOT + ">",
      "\t\tRequire all denied",
      "\t</Directory>",
    );
  }
  lines.push(
    "",
    "\tErrorLog " + APACHE_LOG_DIR + "/" + name + "-error.log",
    "\tCustomLog " + APACHE_LOG_DIR + "/" + name + "-access.log combined",
    "</VirtualHost>",
    "",
  );
  const path = APACHE_SITES_ENABLED + "/" + name + ".conf";
  fs.write(path, lines.join("\n"), { mode: 0o644, owner: OWNER });
  chownBestEffort(path);
  chmodBestEffort(path, 0o644);
}

function provisionApache(layout) {
  const conf = editor.open(APACHE_CONF);

  conf.property("ServerRoot", '"' + APACHE_ROOT + '"');
  conf.property("ServerName", "localhost");
  conf.property("PidFile", '"' + RUN_DIR + '/httpd.pid"');
  conf.property("Mutex", "file:" + RUN_DIR);
  conf.property("DirectoryIndex", "index.php index.html index.htm");
  conf.property("ErrorLog", '"' + APACHE_LOG_DIR + '/error.log"');
  conf.property("CustomLog", '"' + APACHE_LOG_DIR + '/access.log" common');
  conf.property("TypesConfig", "conf/mime.types");
  conf.property("ServerTokens", "Prod");
  conf.property("ServerSignature", "Off");

  if (APACHE_RUN_USER === "root") {
    conf.property("User", DALORADIUS_USER);
    conf.property("Group", DALORADIUS_GROUP);
  }

  // Disable stock event/worker MPMs; mod_php runs under prefork.
  conf.line("^\\s*#?\\s*LoadModule\\s+mpm_event_module", "#LoadModule mpm_event_module modules/mod_mpm_event.so");
  conf.line("^\\s*#?\\s*LoadModule\\s+mpm_worker_module", "#LoadModule mpm_worker_module modules/mod_mpm_worker.so");
  for (const mod of MODULES) {
    conf.line(
      "^\\s*#?\\s*LoadModule\\s+" + mod + "_module",
      "LoadModule " + mod + "_module modules/mod_" + mod + ".so",
    );
  }

  // Replace stock Listen directives with managed portal listeners.
  conf.remove("^\\s*Listen\\s+");
  conf.remove("^\\s*Include\\s+conf/sites-enabled/\\*\\.conf");
  conf.ensure("Listen " + DALORADIUS_USERS_PORT);
  conf.ensure("Listen " + DALORADIUS_OPERATORS_PORT);

  if (!/^\s*LoadModule\s+php_module\b/m.test(conf.read())) {
    conf.add("LoadModule", "php_module modules/libphp.so");
  }
  const phpBlock = conf.sectionNamed("daloradius-php", "# BEGIN DALORADIUS PHP", "# END DALORADIUS PHP");
  phpBlock.reset();
  phpBlock.ensure("<FilesMatch \\.php$>");
  phpBlock.ensure("    SetHandler application/x-httpd-php");
  phpBlock.ensure("</FilesMatch>");

  conf.ensure("Include conf/sites-enabled/*.conf");

  chownBestEffort(APACHE_CONF);
  chmodBestEffort(APACHE_CONF, 0o644);

  const denyParent = layout.version === "v2";
  writeVhost("users", DALORADIUS_USERS_PORT, layout.usersRoot, denyParent);
  writeVhost("operators", DALORADIUS_OPERATORS_PORT, layout.operatorsRoot, denyParent);

  log.info(
    "Configured Apache portals (" +
      layout.version +
      "): users=:" +
      DALORADIUS_USERS_PORT +
      ", operators=:" +
      DALORADIUS_OPERATORS_PORT,
  );
}

module.exports = {
  provisionApache,
};
