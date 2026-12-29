# Multi-stage build for FrankenPHP (ZTS PHP + embedded Caddy server).
#
# Layout: `base` -> `toolchain` -> `setup` -> `runtime`.
#
# Compiles ZTS PHP (--enable-zts --enable-embed) with core + prebuilt PECL
# extensions, builds FrankenPHP via Go/CGO against libphp.so, installs Composer
# and PIE, and strips Go + build dependencies in cleanup while keeping `apt`
# intact for child images (WordPress, Laravel Octane, Symfony, custom apps).
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG PHP_VERSION="8.3.38"
ARG FRANKENPHP_VERSION="1.14.3"
ARG GO_VERSION="1.26.12"
ARG BROTLI_VERSION="1.2.1"
ARG COMPOSER_VERSION="2.11.4"
ARG PIE_VERSION="1.5.3"
ARG PHPREDIS_REF=""
ARG PHP_MEMCACHED_REF=""
ARG PHP_IMAGICK_REF=""
ARG PHP_APCU_REF=""
ARG PHP_IGBINARY_REF=""

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PHP with FrankenPHP" \
    org.opencontainers.image.description="Production ZTS PHP and FrankenPHP container (classic and worker modes), built with forge and supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers \
    com.supanadit.php.version=$PHP_VERSION \
    com.supanadit.frankenphp.version=$FRANKENPHP_VERSION

ENV PATH="/usr/local/bin:$PATH" \
    XDG_DATA_HOME="/opt/containers/data/frankenphp" \
    XDG_CONFIG_HOME="/opt/containers/config/frankenphp"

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
# Setup layer — compile ZTS PHP, PECL extensions, FrankenPHP, Composer, and PIE.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG PHP_VERSION="8.3.38"
ARG FRANKENPHP_VERSION="1.14.3"
ARG GO_VERSION="1.26.12"
ARG BROTLI_VERSION="1.2.1"
ARG COMPOSER_VERSION="2.11.4"
ARG PIE_VERSION="1.5.3"
ARG PHPREDIS_REF=""
ARG PHP_MEMCACHED_REF=""
ARG PHP_IMAGICK_REF=""
ARG PHP_APCU_REF=""
ARG PHP_IGBINARY_REF=""
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var PHP_VERSION=${PHP_VERSION} \
        --var FRANKENPHP_VERSION=${FRANKENPHP_VERSION} \
        --var GO_VERSION=${GO_VERSION} \
        --var BROTLI_VERSION=${BROTLI_VERSION} \
        --var COMPOSER_VERSION=${COMPOSER_VERSION} \
        --var PIE_VERSION=${PIE_VERSION} \
        --var PHPREDIS_REF=${PHPREDIS_REF} \
        --var PHP_MEMCACHED_REF=${PHP_MEMCACHED_REF} \
        --var PHP_IMAGICK_REF=${PHP_IMAGICK_REF} \
        --var PHP_APCU_REF=${PHP_APCU_REF} \
        --var PHP_IGBINARY_REF=${PHP_IGBINARY_REF} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

# ---------------------------------------------------------------------------
# Runtime layer — fetch ezx, install shared php-frankenphp modules, and copy
# the standalone bootstrap entrypoint.
# ---------------------------------------------------------------------------
FROM setup AS runtime

ARG EZX_VERSION=0.8.1
ARG TARGETARCH=amd64

RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && cd /tmp \
    && curl -fsSL https://github.com/supanadit/ezx/releases/download/${EZX_VERSION}/ezx-${EZX_VERSION}-linux-${TARGETARCH} -o ezx-${EZX_VERSION}-linux-${TARGETARCH} \
    && curl -fsSL https://github.com/supanadit/ezx/releases/download/${EZX_VERSION}/ezx-${EZX_VERSION}-linux-${TARGETARCH}.sha256 -o ezx.sha256 \
    && sha256sum -c ezx.sha256 \
    && mv ezx-${EZX_VERSION}-linux-${TARGETARCH} /usr/local/bin/ezx \
    && chmod +x /usr/local/bin/ezx \
    && rm -f ezx.sha256 \
    && rm -rf /var/lib/apt/lists/*

COPY lib/ /opt/container/lib/php-frankenphp/
COPY entrypoint.d/ /opt/container/entrypoint.d/

RUN mkdir -p /opt/containers/data/frankenphp /opt/containers/config/frankenphp/conf.d \
        /opt/containers/logs/frankenphp /opt/containers/run \
        /usr/local/etc/php/conf.d /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html \
        /usr/local/lib/php.ini /usr/local/etc/php/conf.d \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

# Expose HTTP/HTTPS listeners, optional Prometheus metrics port, and loopback health API.
EXPOSE 80 443 2019 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
