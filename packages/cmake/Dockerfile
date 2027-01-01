# Source-built CMake OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1

FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev

FROM ${BASE_ADAM_IMAGE} AS build

ARG CMAKE_VERSION=4.5.2
ARG OPENSSL_VERSION=3.0.22
ARG ZLIB_VERSION=1.3.1
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${CMAKE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-3-Clause" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --var "CMAKE_VERSION=${CMAKE_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-cmake" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-cmake-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
