# Multi-stage build for PHP-FPM + NGINX layered on the php-fpm base image.
#
# Layout: `base` (php-fpm) -> `toolchain` -> `setup` -> `runtime`.
#
# Inherits PHP, core + prebuilt PECL extensions, apt, ezx, and the shared
# /opt/container/lib/php-fpm/ modules from php-fpm, then adds NGINX (built from
# source via forge) and nginx-prometheus-exporter without recompiling PHP.
# syntax=docker/dockerfile:1.6
ARG PHP_FPM_IMAGE=ghcr.io/supanadit/containers/php-fpm:8.3.38-r0.0.1
FROM ${PHP_FPM_IMAGE} AS base

ARG NGINX_VERSION="1.30.9"
ARG NGINX_EXPORTER_VERSION="1.5.5"

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PHP with NGINX" \
    org.opencontainers.image.description="Production PHP-FPM and NGINX container layered on php-fpm, built with forge and supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers \
    com.supanadit.nginx.version=$NGINX_VERSION

ENV PATH="/usr/local/nginx/sbin:${PATH}"

# ---------------------------------------------------------------------------
# Toolchain layer — download and checksum-verify forge.
# ---------------------------------------------------------------------------
FROM base AS toolchain

ARG FORGE_VERSION=1.0.6
ARG TARGETARCH=amd64

RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && cd /tmp \
    && curl -fsSL https://github.com/supanadit/forge/releases/download/${FORGE_VERSION}/forge-${FORGE_VERSION}-linux-${TARGETARCH} -o forge-${FORGE_VERSION}-linux-${TARGETARCH} \
    && curl -fsSL https://github.com/supanadit/forge/releases/download/${FORGE_VERSION}/forge-${FORGE_VERSION}-linux-${TARGETARCH}.sha256 -o forge.sha256 \
    && sha256sum -c forge.sha256 \
    && mv forge-${FORGE_VERSION}-linux-${TARGETARCH} /usr/local/bin/forge \
    && chmod +x /usr/local/bin/forge \
    && rm -f forge.sha256 \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Setup layer — compile NGINX from source and install nginx-prometheus-exporter.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG NGINX_VERSION="1.30.9"
ARG NGINX_EXPORTER_VERSION="1.5.5"
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var NGINX_VERSION=${NGINX_VERSION} \
        --var NGINX_EXPORTER_VERSION=${NGINX_EXPORTER_VERSION} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Runtime layer — install shared php-nginx modules and standalone entrypoint.
# ezx is inherited from php-fpm.
# ---------------------------------------------------------------------------
FROM setup AS runtime

COPY lib/ /opt/container/lib/php-nginx/
COPY entrypoint.d/ /opt/container/entrypoint.d/

RUN mkdir -p /opt/containers/data /opt/containers/config/nginx/conf.d \
        /opt/containers/logs/nginx /opt/containers/logs/php-fpm \
        /opt/containers/run/nginx/client_body /opt/containers/run/nginx/proxy \
        /opt/containers/run/nginx/fastcgi /opt/containers/run/nginx/uwsgi \
        /opt/containers/run/nginx/scgi /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html /usr/local/nginx \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

# Expose NGINX HTTP listener, optional nginx-prometheus-exporter, and loopback health API.
EXPOSE 80 9113 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
