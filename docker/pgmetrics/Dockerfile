# Standalone pgmetrics CLI/sidecar image.
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base

ARG PGMETRICS_VERSION=1.20.0
ARG TARGETARCH=amd64

LABEL org.opencontainers.image.title="pgmetrics" \
    org.opencontainers.image.description="Standalone pgmetrics collector for PostgreSQL" \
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

ARG PGMETRICS_VERSION=1.20.0
ARG TARGETARCH=amd64

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var PGMETRICS_VERSION=${PGMETRICS_VERSION} \
        --var ARCH=${TARGETARCH} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

FROM setup AS runtime
USER nobody
ENTRYPOINT ["/usr/local/bin/pgmetrics"]
