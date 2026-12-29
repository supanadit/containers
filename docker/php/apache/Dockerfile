# Multi-stage build for PHP with Apache HTTP Server (mod_php).
#
# Layout: `base` -> `toolchain` -> `setup` -> `runtime`.
#
# Designed both as a standalone PHP + Apache catalog container and as the shared
# base image for PHP applications (WordPress, daloRADIUS, etc.):
# - `apt` is intentionally retained in the final image so child images can
#   install app-specific runtime packages without rebuilding Apache or PHP.
# - Core PHP extensions are compiled in; optional PECL extensions (redis,
#   memcached, imagick) are prebuilt into PHP's extension_dir and disabled by
#   default, toggled at runtime via PHP_EXTENSIONS or /usr/local/etc/php/conf.d/.
# - Reusable ezx bootstrap modules are installed under /opt/container/lib/php-apache/
#   so child containers inherit PHP/Apache tuning instead of duplicating it.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG PHP_VERSION="8.3.38"
ARG APACHE_VERSION="2.4.66"
ARG APACHE_SHA256="442184763b60936471b88a91275f79d2407733b7aac27e345f270e8bc31c3d49"
ARG APR_VERSION="1.7.6"
ARG APR_SHA256="6a10e7f7430510600af25fabf466e1df61aaae910bf1dc5d10c44a4433ccc81d"
ARG APR_UTIL_VERSION="1.6.5"
ARG APR_UTIL_SHA256="f43a1c8c79eef497a022ec6c99dddbdf57e42001da6ccbfae259631ed5aa2805"
ARG APACHE_EXPORTER_VERSION="1.0.10"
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
    org.opencontainers.image.title="PHP with Apache HTTP Server" \
    org.opencontainers.image.description="Production PHP and Apache HTTP Server base and runtime container, built with forge and supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers \
    com.supanadit.php.version=$PHP_VERSION \
    com.supanadit.apache.version=$APACHE_VERSION

ENV PATH="/usr/local/apache2/bin:/usr/local/bin:$PATH"

# ---------------------------------------------------------------------------
# Toolchain layer — download and checksum-verify forge. Isolated so a
# FORGE_VERSION bump rebuilds a curl-sized layer instead of the source build.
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
# Setup layer — run the declarative forge manifest in a single layer.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG PHP_VERSION="8.3.38"
ARG APACHE_VERSION="2.4.66"
ARG APACHE_SHA256="442184763b60936471b88a91275f79d2407733b7aac27e345f270e8bc31c3d49"
ARG APR_VERSION="1.7.6"
ARG APR_SHA256="6a10e7f7430510600af25fabf466e1df61aaae910bf1dc5d10c44a4433ccc81d"
ARG APR_UTIL_VERSION="1.6.5"
ARG APR_UTIL_SHA256="f43a1c8c79eef497a022ec6c99dddbdf57e42001da6ccbfae259631ed5aa2805"
ARG APACHE_EXPORTER_VERSION="1.0.10"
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
        --var APACHE_VERSION=${APACHE_VERSION} \
        --var APACHE_SHA256=${APACHE_SHA256} \
        --var APR_VERSION=${APR_VERSION} \
        --var APR_SHA256=${APR_SHA256} \
        --var APR_UTIL_VERSION=${APR_UTIL_VERSION} \
        --var APR_UTIL_SHA256=${APR_UTIL_SHA256} \
        --var APACHE_EXPORTER_VERSION=${APACHE_EXPORTER_VERSION} \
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

# Loopback health API surface for HEALTHCHECK and operators.
ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

# ---------------------------------------------------------------------------
# Runtime layer — fetch ezx (runtime-only), install shared php-apache modules,
# and copy the standalone bootstrap entrypoint.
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

# Shared ezx library reusable by child PHP+Apache images (WordPress, daloRADIUS, ...).
COPY lib/ /opt/container/lib/php-apache/

# Standalone entrypoint for direct use of php-apache.
COPY entrypoint.d/ /opt/container/entrypoint.d/

# Pre-create volume-normalized directories and Apache/PHP runtime paths with
# www-data ownership. ezx stays PID 1; httpd either runs directly as www-data
# (unprivileged ports) or binds port 80 and drops workers to www-data.
RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs/apache /opt/containers/run \
        /usr/local/apache2/conf/sites-enabled /usr/local/etc/php/conf.d /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html \
        /usr/local/apache2/conf /usr/local/apache2/logs /usr/local/lib/php.ini /usr/local/etc/php/conf.d \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

# Expose Apache HTTP listener, optional apache_exporter metrics port, and loopback health API.
EXPOSE 80 9117 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
