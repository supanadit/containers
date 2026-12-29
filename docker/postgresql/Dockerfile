# Multi-stage build for lean PostgreSQL core (PG + contrib + pgBackRest + ezx).
# Child variants (`ha/`, `full/`) layer on top of this image.
#
# Layout: `base` -> `toolchain` (forge) -> `setup` -> `runtime`.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG POSTGRESQL_VERSION=19.0
ARG PGBACKREST_VERSION=2.60.2

# Build metadata
ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PostgreSQL" \
    org.opencontainers.image.description="Lean PostgreSQL core container with contrib, pgBackRest, and ezx supervision" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers

ENV PG_CONFIG=/usr/local/pgsql/bin/pg_config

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
# Setup layer — compile PostgreSQL core, contrib, and pgBackRest.
# Keeps `apt` and PG headers (/usr/local/pgsql/include) so child variants
# (`postgresql-ha`, `postgresql-full`) can install Patroni and C extensions.
# ---------------------------------------------------------------------------
FROM toolchain AS setup

ARG POSTGRESQL_VERSION=19.0
ARG PGBACKREST_VERSION=2.60.2

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var POSTGRESQL_VERSION=${POSTGRESQL_VERSION} \
        --var PGBACKREST_VERSION=${PGBACKREST_VERSION} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/usr/local/pgsql/bin:$PATH"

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
    && chown -R postgres:postgres /opt/container /opt/containers \
    && chmod -R 755 /opt/container/

ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

STOPSIGNAL SIGTERM

# Expose PostgreSQL and loopback ezx health API ports.
EXPOSE 5432 8080

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
