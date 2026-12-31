# Source-built curl / libcurl OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1
ARG ZSTD_IMAGE=localhost/pkg-zstd:1.5.7-r1
ARG ZSTD_DEV_IMAGE=localhost/pkg-zstd:1.5.7-dev-r1

FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev
FROM ${ZSTD_IMAGE} AS dep-zstd
FROM ${ZSTD_DEV_IMAGE} AS dep-zstd-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG CURL_VERSION=8.24.0
ARG OPENSSL_VERSION=3.0.22
ARG ZLIB_VERSION=1.3.1
ARG ZSTD_VERSION=1.5.7
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
COPY --from=dep-zstd /opt/forge/ /opt/forge/
COPY --from=dep-zstd-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${CURL_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "curl" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --dep "zstd@${ZSTD_VERSION}-r1" \
    --var "CURL_VERSION=${CURL_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-curl" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-curl-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
