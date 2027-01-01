# Source-built Git OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG CURL_IMAGE=localhost/pkg-curl:8.24.0-r1
ARG CURL_DEV_IMAGE=localhost/pkg-curl:8.24.0-dev-r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1
ARG EXPAT_IMAGE=localhost/pkg-expat:2.11.0-r1
ARG EXPAT_DEV_IMAGE=localhost/pkg-expat:2.11.0-dev-r1

FROM ${CURL_IMAGE} AS dep-curl
FROM ${CURL_DEV_IMAGE} AS dep-curl-dev
FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev
FROM ${EXPAT_IMAGE} AS dep-expat
FROM ${EXPAT_DEV_IMAGE} AS dep-expat-dev

FROM ${BASE_ADAM_IMAGE} AS build

ARG GIT_VERSION=2.98.0
ARG CURL_VERSION=8.24.0
ARG OPENSSL_VERSION=3.0.22
ARG ZLIB_VERSION=1.3.1
ARG EXPAT_VERSION=2.11.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-curl /opt/forge/ /opt/forge/
COPY --from=dep-curl-dev /opt/forge/ /opt/forge/
COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
COPY --from=dep-expat /opt/forge/ /opt/forge/
COPY --from=dep-expat-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${GIT_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-2.0-only" \
    --dep "curl@${CURL_VERSION}-r1" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --dep "expat@${EXPAT_VERSION}-r1" \
    --var "GIT_VERSION=${GIT_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-git" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-git-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
