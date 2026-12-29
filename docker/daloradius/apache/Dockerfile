# Multi-stage build for daloRADIUS layered on the shared php-apache base image.
#
# Layout: `base` (php-apache) -> `toolchain` (forge) -> `setup` -> `runtime`.
# syntax=docker/dockerfile:1.6
ARG PHP_APACHE_IMAGE=ghcr.io/supanadit/containers/php-apache:8.3.38-r0.0.2
FROM ${PHP_APACHE_IMAGE} AS base

ARG DALORADIUS_VERSION="master"

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="daloRADIUS with Apache and PHP" \
    org.opencontainers.image.description="Production daloRADIUS container layered on php-apache, supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers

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
# Setup layer — install DB/RADIUS CLI tools and fetch daloRADIUS source.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG DALORADIUS_VERSION="master"
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var DALORADIUS_VERSION=${DALORADIUS_VERSION} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Runtime layer — overlay daloRADIUS entrypoint (ezx & lib/php-apache come
# from the php-apache base image).
# ---------------------------------------------------------------------------
FROM setup AS runtime

COPY entrypoint.d/ /opt/container/entrypoint.d/

RUN mkdir -p /opt/containers/data /opt/containers/config/apache/conf.d /opt/containers/config/php/conf.d /opt/containers/logs/apache /opt/containers/run /usr/local/apache2/conf/sites-enabled \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/daloradius /usr/local/apache2/conf /usr/local/apache2/logs /usr/local/lib/php.ini /usr/local/etc/php/conf.d \
    && chmod -R 755 /opt/container/entrypoint.d

WORKDIR /var/www/daloradius

STOPSIGNAL SIGTERM

# Expose users portal (3080), operators portal (4080), and loopback ezx health API.
EXPOSE 3080 4080 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
