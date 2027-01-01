# Source-built Ninja OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG CMAKE_IMAGE=localhost/pkg-cmake:4.5.2-r1

FROM ${CMAKE_IMAGE} AS dep-cmake

FROM ${BASE_ADAM_IMAGE} AS build

ARG NINJA_VERSION=1.13.2
ARG CMAKE_VERSION=4.5.2
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-cmake /opt/forge/ /opt/forge/

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${NINJA_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Apache-2.0" \
    --dep "cmake@${CMAKE_VERSION}-r1" \
    --var "NINJA_VERSION=${NINJA_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-ninja" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-ninja-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
