# Source-built libjpeg-turbo OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG CMAKE_IMAGE=localhost/pkg/v1/cmake:4.5.2-r1

FROM ${CMAKE_IMAGE} AS dep-cmake

FROM ${BASE_ADAM_IMAGE} AS build

ARG LIBJPEGTURBO_VERSION=3.1.1
ARG TARGETARCH=amd64
ARG ABI=v1
COPY --from=dep-cmake /opt/forge/ /opt/forge/

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBJPEGTURBO_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-3-Clause" \
    --var "LIBJPEGTURBO_VERSION=${LIBJPEGTURBO_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libjpeg-turbo" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libjpeg-turbo-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
