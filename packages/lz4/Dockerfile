# Source-built lz4 OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1

FROM ${BASE_FORGE_IMAGE} AS build

ARG LZ4_VERSION=1.10.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LZ4_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-2-Clause" \
    --var "LZ4_VERSION=${LZ4_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-lz4" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-lz4-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
