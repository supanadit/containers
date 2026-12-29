# PostgreSQL Full — layers server C extensions on top of `postgresql-ha`.
# syntax=docker/dockerfile:1.6
ARG POSTGRESQL_HA_IMAGE=ghcr.io/supanadit/containers/postgresql-ha:19.0-r0.1.1
FROM ${POSTGRESQL_HA_IMAGE} AS base

ARG POSTGRESQL_VERSION=19.0
ARG PGAUDIT_VERSION=19.0
ARG CITUS_VERSION=15.0.0
ARG PG_STAT_MONITOR_VERSION=2.4.1
ARG DECODERBUFS_VERSION=v3.4.1.Final
ARG HYPO_PG_VERSION=1.4.6
ARG PGREPACK_VERSION=1.5.3
ARG PG_CRON_VERSION=1.6.8

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PostgreSQL Full" \
    org.opencontainers.image.description="PostgreSQL HA with bundled server C extensions (Citus, pgAudit, decoderbufs, pg_repack, pg_cron, HypoPG, pg_stat_monitor)" \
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

ARG POSTGRESQL_VERSION=19.0
ARG PGAUDIT_VERSION=19.0
ARG CITUS_VERSION=15.0.0
ARG PG_STAT_MONITOR_VERSION=2.4.1
ARG DECODERBUFS_VERSION=v3.4.1.Final
ARG HYPO_PG_VERSION=1.4.6
ARG PGREPACK_VERSION=1.5.3
ARG PG_CRON_VERSION=1.6.8

COPY forge.toml /opt/forge.toml

RUN apt-get update \
    && forge build --verbose \
        --var POSTGRESQL_VERSION=${POSTGRESQL_VERSION} \
        --var PGAUDIT_VERSION=${PGAUDIT_VERSION} \
        --var CITUS_VERSION=${CITUS_VERSION} \
        --var PG_STAT_MONITOR_VERSION=${PG_STAT_MONITOR_VERSION} \
        --var DECODERBUFS_VERSION=${DECODERBUFS_VERSION} \
        --var HYPO_PG_VERSION=${HYPO_PG_VERSION} \
        --var PGREPACK_VERSION=${PGREPACK_VERSION} \
        --var PG_CRON_VERSION=${PG_CRON_VERSION} \
        /opt/forge.toml \
    && rm -f /opt/forge.toml /usr/local/bin/forge \
    && rm -rf /var/lib/apt/lists/*

EXPOSE 5432 8008 8080
