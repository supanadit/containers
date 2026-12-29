# PostgreSQL HA — layers CPython + Patroni on top of lean `postgresql` core.
# syntax=docker/dockerfile:1.6
ARG POSTGRESQL_IMAGE=ghcr.io/supanadit/containers/postgresql:19.0-r0.3.1
FROM ${POSTGRESQL_IMAGE} AS base

ARG PYTHON_VERSION=v3.13.9
ARG PATRONI_VERSION=v5.0.0

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PostgreSQL HA" \
    org.opencontainers.image.description="PostgreSQL with Patroni HA layered on lean postgresql core, supervised by ezx" \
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

ARG PYTHON_VERSION=v3.13.9
ARG PATRONI_VERSION=v5.0.0

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var PYTHON_VERSION=${PYTHON_VERSION} \
        --var PATRONI_VERSION=${PATRONI_VERSION} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

# Expose PostgreSQL, Patroni REST API, and loopback ezx health API.
EXPOSE 5432 8008 8080
