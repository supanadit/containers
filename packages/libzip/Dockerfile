# Source-built libzip OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG BZIP2_IMAGE=localhost/pkg/v1/bzip2:1.0.8-r1
ARG BZIP2_DEV_IMAGE=localhost/pkg/v1/bzip2:1.0.8-dev-r1
ARG ZLIB_IMAGE=localhost/pkg/v1/zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg/v1/zlib:1.3.1-dev-r1
ARG OPENSSL_IMAGE=localhost/pkg/v1/openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg/v1/openssl:3.0.22-dev-r1
ARG CMAKE_IMAGE=localhost/pkg/v1/cmake:4.5.2-r1

FROM ${BZIP2_IMAGE} AS dep-bzip2
FROM ${BZIP2_DEV_IMAGE} AS dep-bzip2-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev
FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${CMAKE_IMAGE} AS dep-cmake

FROM ${BASE_ADAM_IMAGE} AS build

ARG LIBZIP_VERSION=1.11.4
ARG TARGETARCH=amd64
ARG ABI=v1
COPY --from=dep-bzip2 /opt/forge/ /opt/forge/
COPY --from=dep-bzip2-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-cmake /opt/forge/ /opt/forge/

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBZIP_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-3-Clause" \
    --dep "bzip2@1.0.8-r1" \
    --dep "zlib@1.3.1-r1" \
    --dep "openssl@3.0.22-r1" \
    --var "LIBZIP_VERSION=${LIBZIP_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libzip" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libzip-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
