// caddy.js — shared Caddyfile generator for php-caddy and child PHP stacks
// (WordPress, Laravel, Symfony, custom PHP apps).
const { fs, log } = require("ezx");
const { chmodBestEffort, chownBestEffort } = require("../php-fpm/fs");

function renderCaddyfile(opts) {
  const port = opts.port || "80";
  const siteAddress = opts.siteAddress || ":" + port;
  const docRoot = opts.documentRoot || "/var/www/html";
  const fpmUpstream = opts.fpmListen && String(opts.fpmListen).startsWith("/")
    ? "unix//" + opts.fpmListen
    : opts.fpmListen || "127.0.0.1:9000";
  const logDir = opts.logDir || "/opt/containers/logs/caddy";
  const confD = opts.confD || "/opt/containers/config/caddy/conf.d";
  const autoHttps = !!opts.autoHttps;
  const metricsEnabled = !!opts.metrics;
  const metricsPort = opts.metricsPort || "2019";

  const L = [
    "# Caddyfile — managed by ezx bootstrap. Do not edit by hand.",
    "{",
    "    admin off",
  ];
  if (!autoHttps) {
    L.push("    auto_https off");
  }
  if (metricsEnabled) {
    L.push("    metrics");
  }
  if (opts.trustedProxyIps) {
    const proxies = String(opts.trustedProxyIps)
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(" ");
    if (proxies) {
      L.push("    servers {");
      L.push("        trusted_proxies static " + proxies);
      L.push("    }");
    }
  }
  L.push("}");
  L.push("");

  if (metricsEnabled) {
    L.push("http://:" + metricsPort + " {");
    L.push("    metrics /metrics");
    L.push("}");
    L.push("");
  }

  L.push(siteAddress + " {");
  L.push("    root * " + docRoot);
  L.push("");
  L.push("    log {");
  L.push("        output file " + logDir + "/access.log");
  L.push("    }");

  if (opts.compression) {
    L.push("    encode zstd gzip");
  }

  if (opts.securityHeaders || opts.hideServerInfo || opts.hsts) {
    L.push("    header {");
    if (opts.hideServerInfo) {
      L.push("        -Server");
    }
    if (opts.securityHeaders || opts.hideServerInfo) {
      L.push("        -X-Powered-By");
    }
    if (opts.securityHeaders) {
      L.push('        X-Content-Type-Options "nosniff"');
      L.push('        X-Frame-Options "SAMEORIGIN"');
      L.push('        Referrer-Policy "strict-origin-when-cross-origin"');
      L.push('        Permissions-Policy "geolocation=(), microphone=(), camera=()"');
    }
    if (opts.hsts) {
      L.push('        Strict-Transport-Security "max-age=31536000"');
    }
    L.push("    }");
  }

  if (opts.blockDotfiles !== false) {
    L.push("    @dotfiles {");
    L.push("        path */.*");
    L.push("        not path /.well-known/*");
    L.push("    }");
    L.push("    respond @dotfiles 403");
  }

  if (opts.expiresCaching) {
    L.push("    @static {");
    L.push("        path *.css *.js *.jpg *.jpeg *.png *.gif *.webp *.avif *.svg *.ico *.woff *.woff2 *.ttf *.otf *.mp4");
    L.push("    }");
    L.push('    header @static Cache-Control "public, max-age=31536000, immutable"');
  }

  if (opts.includeConfD !== false) {
    L.push("    import " + confD + "/*.caddy");
  }

  L.push("    php_fastcgi " + fpmUpstream);
  L.push("    file_server");
  L.push("}");
  L.push("");

  return L.join("\n");
}

function provisionCaddy(opts) {
  const confPath = opts.confPath || "/opt/containers/config/caddy/Caddyfile";
  const owner = opts.owner || "www-data:www-data";

  if (opts.customConfig && fs.exists(confPath)) {
    log.info("Using user-supplied Caddyfile at " + confPath);
    return confPath;
  }

  const content = renderCaddyfile(opts);

  fs.write(confPath, content, { mode: 0o644 });
  chownBestEffort(confPath, owner, false);
  chmodBestEffort(confPath, 0o644);
  log.info(
    "Configured Caddy (site=" +
      (opts.siteAddress || ":" + (opts.port || "80")) +
      ", fpm=" +
      (opts.fpmListen || "127.0.0.1:9000") +
      ")",
  );
  return confPath;
}

module.exports = {
  renderCaddyfile,
  provisionCaddy,
};
