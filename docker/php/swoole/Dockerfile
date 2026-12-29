# Multi-stage build for PHP + Swoole layered on the php-fpm base image.
#
# Layout: `base` (php-fpm) -> `toolchain` -> `setup` -> `runtime`.
#
# Inherits PHP, core + prebuilt PECL extensions, Composer, PIE, apt, ezx, and
# /opt/container/lib/php-fpm/, then compiles the Swoole C/C++ extension against
# the installed PHP headers without recompiling PHP itself.
# syntax=docker/dockerfile:1.6
ARG PHP_FPM_IMAGE=ghcr.io/supanadit/containers/php-fpm:8.3.38-r0.0.2
FROM ${PHP_FPM_IMAGE} AS base

ARG SWOOLE_VERSION="6.3.3"

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PHP with Swoole" \
    org.opencontainers.image.description="Production PHP and Swoole coroutine runtime layered on php-fpm, built with forge and supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers \
    com.supanadit.swoole.version=$SWOOLE_VERSION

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
# Setup layer — compile Swoole against the inherited PHP headers.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG SWOOLE_VERSION="6.3.3"
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var SWOOLE_VERSION=${SWOOLE_VERSION} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Runtime layer — copy standalone Swoole entrypoint.
# ---------------------------------------------------------------------------
FROM setup AS runtime

COPY entrypoint.d/ /opt/container/entrypoint.d/

RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs/swoole /opt/containers/run /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html /usr/local/etc/php/conf.d \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

# Expose default Swoole HTTP port (8081) and loopback ezx health API (8080).
EXPOSE 8081 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
