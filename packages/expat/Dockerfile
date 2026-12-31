# Source-built expat OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1

FROM ${BASE_FORGE_IMAGE} AS build

ARG EXPAT_VERSION=2.11.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN EXPAT_TAG="R_$(echo "${EXPAT_VERSION}" | tr '.' '_')" \
    && forge pack --verbose \
    --out /pkg \
    --version "${EXPAT_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "MIT" \
    --var "EXPAT_VERSION=${EXPAT_VERSION}" \
    --var "EXPAT_TAG=${EXPAT_TAG}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-expat" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-expat-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
