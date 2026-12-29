# Multi-stage build for standalone PgBouncer supervised by ezx.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG PGBOUNCER_VERSION=1.26.2
ARG PGBOUNCER_TAG=pgbouncer_1_26_2

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PgBouncer" \
    org.opencontainers.image.description="Standalone PgBouncer connection pooler supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers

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

FROM toolchain AS setup

ARG PGBOUNCER_VERSION=1.26.2
ARG PGBOUNCER_TAG=pgbouncer_1_26_2

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var PGBOUNCER_VERSION=${PGBOUNCER_VERSION} \
        --var PGBOUNCER_TAG=${PGBOUNCER_TAG} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/usr/local/pgbouncer/bin:$PATH"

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

RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs /opt/containers/run \
    && chown -R pgbouncer:pgbouncer /opt/container /opt/containers \
    && chmod -R 755 /opt/container/

ENV EZX_HEALTH_ADDR="127.0.0.1:8080"

STOPSIGNAL SIGTERM

EXPOSE 6432 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
