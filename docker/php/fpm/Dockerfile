# Multi-stage build for PHP-FPM.
#
# Layout: `base` -> `toolchain` -> `setup` -> `runtime`.
#
# Designed both as a standalone PHP-FPM catalog container (listening on :9000)
# and as the shared base image for PHP-FPM + web server stacks (php-nginx,
# php-caddy, and downstream apps like WordPress):
# - `apt` is intentionally retained in the final image so child images can
#   install web servers or app-specific runtime packages without recompiling PHP.
# - Core PHP extensions are compiled in; optional PECL extensions (redis,
#   memcached, imagick) are prebuilt into PHP's extension_dir and disabled by
#   default, toggled at runtime via PHP_EXTENSIONS or /usr/local/etc/php/conf.d/.
# - Reusable ezx bootstrap modules live under /opt/container/lib/php-fpm/.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG PHP_VERSION="8.3.38"
ARG COMPOSER_VERSION="2.11.4"
ARG PIE_VERSION="1.5.3"
ARG PHPREDIS_REF=""
ARG PHP_MEMCACHED_REF=""
ARG PHP_IMAGICK_REF=""
ARG PHP_APCU_REF=""
ARG PHP_IGBINARY_REF=""

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PHP-FPM" \
    org.opencontainers.image.description="Production PHP-FPM base and standalone runtime container, built with forge and supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers \
    com.supanadit.php.version=$PHP_VERSION

ENV PATH="/usr/local/sbin:/usr/local/bin:$PATH"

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
# Setup layer — run the declarative forge manifest in one layer.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG PHP_VERSION="8.3.38"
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
# Runtime layer — fetch ezx, install shared php-fpm modules, and copy the
# standalone bootstrap entrypoint.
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

# Shared ezx library reusable by php-nginx, php-caddy, and child PHP images.
COPY lib/ /opt/container/lib/php-fpm/

# Standalone entrypoint for direct use of php-fpm.
COPY entrypoint.d/ /opt/container/entrypoint.d/

# Pre-create volume-normalized directories and PHP runtime paths with www-data
# ownership. ezx stays PID 1 and runs php-fpm directly as www-data.
RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs/php-fpm /opt/containers/run \
        /usr/local/etc/php/conf.d /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html \
        /usr/local/lib/php.ini /usr/local/etc/php/conf.d \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

# Expose FastCGI port (9000) and loopback health API (8080).
EXPOSE 9000 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
