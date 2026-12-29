// nginx.js — shared NGINX configuration generator for php-nginx and child
// PHP stacks (WordPress, Laravel, Symfony, custom PHP apps).
const { fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("../php-fpm/fs");

const DEFAULT_COMPRESS_TYPES = [
  "text/plain",
  "text/css",
  "text/xml",
  "text/javascript",
  "application/javascript",
  "application/x-javascript",
  "application/json",
  "application/xml",
  "application/rss+xml",
  "application/atom+xml",
  "image/svg+xml",
  "font/ttf",
  "font/otf",
  "font/woff",
  "font/woff2",
];

function renderNginxConf(opts) {
  const runDir = opts.runDir || "/opt/containers/run";
  const logDir = opts.logDir || "/opt/containers/logs/nginx";
  const confD = opts.confD || "/opt/containers/config/nginx/conf.d";
  const workerProcesses = opts.workerProcesses || "auto";
  const workerConnections = opts.workerConnections || "1024";
  const clientMaxBodySize = opts.clientMaxBodySize || "64m";
  const runAsRoot = !!opts.runAsRoot;
  const user = opts.user || "www-data";
  const group = opts.group || "www-data";

  const L = [
    "# nginx.conf — managed by ezx bootstrap. Do not edit by hand.",
  ];
  if (runAsRoot) {
    L.push("user " + user + " " + group + ";");
  }
  L.push("worker_processes " + workerProcesses + ";");
  L.push("pid " + runDir + "/nginx.pid;");
  L.push("error_log " + logDir + "/error.log warn;");
  L.push("");
  L.push("events {");
  L.push("    worker_connections " + workerConnections + ";");
  L.push("}");
  L.push("");
  L.push("http {");
  L.push("    include /usr/local/nginx/conf/mime.types;");
  L.push("    default_type application/octet-stream;");
  L.push("");
  L.push("    access_log " + logDir + "/access.log;");
  L.push("    sendfile on;");
  L.push("    tcp_nopush on;");
  L.push("    keepalive_timeout 65;");
  L.push("    client_max_body_size " + clientMaxBodySize + ";");
  L.push("");
  L.push("    client_body_temp_path " + runDir + "/nginx/client_body;");
  L.push("    proxy_temp_path " + runDir + "/nginx/proxy;");
  L.push("    fastcgi_temp_path " + runDir + "/nginx/fastcgi;");
  L.push("    uwsgi_temp_path " + runDir + "/nginx/uwsgi;");
  L.push("    scgi_temp_path " + runDir + "/nginx/scgi;");

  if (opts.hideServerInfo) {
    L.push("    server_tokens off;");
  }

  if (opts.trustedProxyIps) {
    L.push("");
    L.push("    real_ip_header X-Forwarded-For;");
    L.push("    real_ip_recursive on;");
    for (const cidr of String(opts.trustedProxyIps).split(",")) {
      const v = cidr.trim();
      if (v) L.push("    set_real_ip_from " + v + ";");
    }
  }

  if (opts.compression) {
    const types = opts.compressTypes
      ? String(opts.compressTypes).split(/[,\s]+/).map((t) => t.trim()).filter(Boolean)
      : DEFAULT_COMPRESS_TYPES;
    L.push("");
    L.push("    gzip on;");
    L.push("    gzip_vary on;");
    L.push("    gzip_proxied any;");
    L.push("    gzip_comp_level 5;");
    L.push("    gzip_min_length 256;");
    L.push("    gzip_types " + types.join(" ") + ";");
  }

  L.push("");
  L.push("    include " + confD + "/*.conf;");
  L.push("}");
  L.push("");

  return L.join("\n");
}

function renderDefaultSiteConf(opts) {
  const port = opts.port || "80";
  const serverName = opts.serverName || "_";
  const docRoot = opts.documentRoot || "/var/www/html";
  const indexFiles = opts.indexFiles || "index.php index.html index.htm";
  const fpmUpstream = opts.fpmListen && String(opts.fpmListen).startsWith("/")
    ? "unix:" + opts.fpmListen
    : opts.fpmListen || "127.0.0.1:9000";
  const frontController = opts.frontController !== false;

  const L = [
    "# default.conf — managed by ezx bootstrap. Do not edit by hand.",
    "server {",
    "    listen " + port + ";",
    "    server_name " + serverName + ";",
    "    root " + docRoot + ";",
    "    index " + indexFiles + ";",
    "",
  ];

  if (opts.securityHeaders) {
    L.push('    add_header X-Content-Type-Options "nosniff" always;');
    L.push('    add_header X-Frame-Options "SAMEORIGIN" always;');
    L.push('    add_header Referrer-Policy "strict-origin-when-cross-origin" always;');
    L.push('    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;');
  }
  if (opts.hsts) {
    L.push('    add_header Strict-Transport-Security "max-age=31536000" always;');
  }
  if (opts.securityHeaders || opts.hideServerInfo) {
    L.push("    fastcgi_hide_header X-Powered-By;");
  }

  L.push("    location / {");
  if (frontController) {
    L.push("        try_files $uri $uri/ /index.php?$query_string;");
  } else {
    L.push("        try_files $uri $uri/ =404;");
  }
  L.push("    }");
  L.push("");
  L.push("    location ~ \\.php$ {");
  L.push("        try_files $uri =404;");
  L.push("        include /usr/local/nginx/conf/fastcgi_params;");
  L.push("        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;");
  L.push("        fastcgi_index index.php;");
  L.push("        fastcgi_pass " + fpmUpstream + ";");
  L.push("    }");

  if (opts.expiresCaching) {
    const ttl = opts.expiresAssets || "365d";
    L.push("");
    L.push("    location ~* \\.(?:css|js|jpe?g|png|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp4)$ {");
    L.push("        expires " + ttl + ";");
    L.push('        add_header Cache-Control "public, immutable";');
    L.push("        access_log off;");
    L.push("    }");
  }

  if (opts.blockDotfiles !== false) {
    L.push("");
    L.push("    location ~ /\\.(?!well-known).* {");
    L.push("        deny all;");
    L.push("    }");
  }

  L.push("}");
  L.push("");

  if (opts.status) {
    const statusPort = opts.statusPort || "8082";
    L.push("server {");
    L.push("    listen 127.0.0.1:" + statusPort + ";");
    L.push("    server_name localhost;");
    L.push("    access_log off;");
    L.push("    location /stub_status {");
    L.push("        stub_status;");
    L.push("        allow 127.0.0.1;");
    L.push("        deny all;");
    L.push("    }");
    L.push("}");
    L.push("");
  }

  return L.join("\n");
}

function provisionNginx(opts) {
  const confPath = opts.confPath || "/opt/containers/config/nginx/nginx.conf";
  const confD = opts.confD || "/opt/containers/config/nginx/conf.d";
  const defaultSitePath = confD + "/default.conf";
  const owner = opts.owner || "www-data:www-data";

  if (opts.customConfig && fs.exists(confPath)) {
    log.info("Using user-supplied NGINX config at " + confPath);
    return confPath;
  }

  fs.write(confPath, renderNginxConf(opts), { mode: 0o644 });
  chownBestEffort(confPath, owner, false);
  chmodBestEffort(confPath, 0o644);

  if (opts.writeDefaultSite !== false) {
    fs.write(defaultSitePath, renderDefaultSiteConf(opts), { mode: 0o644 });
    chownBestEffort(defaultSitePath, owner, false);
    chmodBestEffort(defaultSitePath, 0o644);
  }

  log.info("Configured NGINX (port=" + (opts.port || "80") + ", fpm=" + (opts.fpmListen || "127.0.0.1:9000") + ")");
  return confPath;
}

module.exports = {
  renderNginxConf,
  renderDefaultSiteConf,
  provisionNginx,
};
