# Multi-stage build for MySQL (with matching Percona XtraBackup and ezx).
#
# Layout: `base` -> `toolchain` (forge) -> `setup` -> `runtime` (ezx).
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG MYSQL_VERSION=8.4.5
ARG XTRABACKUP_VERSION=8.4.0-2

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="MySQL" \
    org.opencontainers.image.description="MySQL built from source with Percona XtraBackup and ezx supervision" \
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
# Setup layer — compile MySQL core and matching Percona XtraBackup.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG MYSQL_VERSION=8.4.5
ARG XTRABACKUP_VERSION=8.4.0-2

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var MYSQL_VERSION=${MYSQL_VERSION} \
        --var XTRABACKUP_VERSION=${XTRABACKUP_VERSION} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/usr/local/mysql/bin:$PATH"

# ---------------------------------------------------------------------------
# Runtime layer — fetch ezx and copy entrypoint scripts.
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

RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs /opt/containers/run /opt/containers/backup \
    && chown -R mysql:mysql /opt/container /opt/containers \
    && chmod -R 755 /opt/container/

ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

STOPSIGNAL SIGTERM

# Expose MySQL, X Protocol, and loopback ezx health API ports.
EXPOSE 3306 33060 8080

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
