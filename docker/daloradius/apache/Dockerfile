# Multi-stage build for daloRADIUS with Apache HTTP Server and PHP.
#
# Layout: `base` -> `toolchain` -> `setup` -> `runtime`.
#
# - `toolchain` downloads and checksum-verifies the forge builder.
# - `setup` runs forge.toml (APR, APR-util, httpd, PHP 8.3, daloRADIUS).
# - `runtime` downloads ezx and copies the JavaScript bootstrap entrypoint.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG DALORADIUS_VERSION="master"
ARG APACHE_VERSION="2.4.66"
ARG PHP_VERSION="8.3.23"
ARG APR_VERSION="1.7.6"
ARG APR_UTIL_VERSION="1.6.5"

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="daloRADIUS with Apache and PHP" \
    org.opencontainers.image.description="Production daloRADIUS container with Apache and PHP 8.3, supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers

ENV PATH="/usr/local/apache2/bin:/usr/local/bin:$PATH"

# ---------------------------------------------------------------------------
# Toolchain layer — download and checksum-verify forge.
# ---------------------------------------------------------------------------
FROM base AS toolchain

ARG FORGE_VERSION=1.0.6
ARG TARGETARCH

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

ARG DALORADIUS_VERSION="master"
ARG APACHE_VERSION="2.4.66"
ARG PHP_VERSION="8.3.23"
ARG APR_VERSION="1.7.6"
ARG APR_UTIL_VERSION="1.6.5"
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var DALORADIUS_VERSION=${DALORADIUS_VERSION} \
        --var APACHE_VERSION=${APACHE_VERSION} \
        --var PHP_VERSION=${PHP_VERSION} \
        --var APR_VERSION=${APR_VERSION} \
        --var APR_UTIL_VERSION=${APR_UTIL_VERSION} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

# ---------------------------------------------------------------------------
# Runtime layer — fetch ezx (runtime-only) and copy entrypoint modules.
# ---------------------------------------------------------------------------
FROM setup AS runtime

ARG EZX_VERSION=0.8.1
ARG TARGETARCH

RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && cd /tmp \
    && curl -fsSL https://github.com/supanadit/ezx/releases/download/${EZX_VERSION}/ezx-${EZX_VERSION}-linux-${TARGETARCH} -o ezx-${EZX_VERSION}-linux-${TARGETARCH} \
    && curl -fsSL https://github.com/supanadit/ezx/releases/download/${EZX_VERSION}/ezx-${EZX_VERSION}-linux-${TARGETARCH}.sha256 -o ezx.sha256 \
    && sha256sum -c ezx.sha256 \
    && mv ezx-${EZX_VERSION}-linux-${TARGETARCH} /usr/local/bin/ezx \
    && chmod +x /usr/local/bin/ezx \
    && rm -f ezx.sha256 \
    && rm -rf /var/lib/apt/lists/*

COPY entrypoint.d/ /opt/container/entrypoint.d/

# Pre-create the volume-normalized directories and hand ownership to www-data.
# Both portal ports (3080, 4080) are unprivileged, so ezx runs httpd directly
# as www-data while keeping ezx as PID 1.
RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs/apache /opt/containers/run /usr/local/apache2/conf/sites-enabled \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/daloradius /usr/local/apache2/conf /usr/local/apache2/logs /usr/local/lib/php.ini \
    && chmod -R 755 /opt/container/entrypoint.d

WORKDIR /var/www/daloradius

STOPSIGNAL SIGTERM

# Expose users portal (3080), operators portal (4080), and loopback ezx health API.
EXPOSE 3080 4080 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
