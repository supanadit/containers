# Source-built c-ares OCI package images (targets: runtime, dev). Zero apt.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1

FROM ${BASE_FORGE_IMAGE} AS build

ARG CARES_VERSION=1.34.5
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${CARES_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "MIT" \
    --var "CARES_VERSION=${CARES_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-c-ares" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-c-ares-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
