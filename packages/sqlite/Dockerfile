# Source-built SQLite OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1

FROM ${BASE_ADAM_IMAGE} AS build

ARG SQLITE_VERSION=3.55.0
ARG SQLITE_YEAR=2026
ARG SQLITE_CODE=3550000
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${SQLITE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "blessing" \
    --var "SQLITE_VERSION=${SQLITE_VERSION}" \
    --var "SQLITE_YEAR=${SQLITE_YEAR}" \
    --var "SQLITE_CODE=${SQLITE_CODE}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-sqlite" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-sqlite-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
