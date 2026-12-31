# Source-built Apache HTTP Server (httpd) OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r2
ARG APR_IMAGE=localhost/pkg-apr:1.7.6-r1
ARG APR_DEV_IMAGE=localhost/pkg-apr:1.7.6-dev-r1
ARG APRUTIL_IMAGE=localhost/pkg-apr-util:1.6.5-r1
ARG APRUTIL_DEV_IMAGE=localhost/pkg-apr-util:1.6.5-dev-r1
ARG EXPAT_IMAGE=localhost/pkg-expat:2.11.0-r1
ARG EXPAT_DEV_IMAGE=localhost/pkg-expat:2.11.0-dev-r1
ARG PCRE2_IMAGE=localhost/pkg-pcre2:10.50-r1
ARG PCRE2_DEV_IMAGE=localhost/pkg-pcre2:10.50-dev-r1
ARG BROTLI_IMAGE=localhost/pkg-brotli:1.2.1-r1
ARG BROTLI_DEV_IMAGE=localhost/pkg-brotli:1.2.1-dev-r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1

FROM ${APR_IMAGE} AS dep-apr
FROM ${APR_DEV_IMAGE} AS dep-apr-dev
FROM ${APRUTIL_IMAGE} AS dep-apr-util
FROM ${APRUTIL_DEV_IMAGE} AS dep-apr-util-dev
FROM ${EXPAT_IMAGE} AS dep-expat
FROM ${EXPAT_DEV_IMAGE} AS dep-expat-dev
FROM ${PCRE2_IMAGE} AS dep-pcre2
FROM ${PCRE2_DEV_IMAGE} AS dep-pcre2-dev
FROM ${BROTLI_IMAGE} AS dep-brotli
FROM ${BROTLI_DEV_IMAGE} AS dep-brotli-dev
FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG APACHE_VERSION=2.4.66
ARG APR_VERSION=1.7.6
ARG APRUTIL_VERSION=1.6.5
ARG PCRE2_VERSION=10.50
ARG BROTLI_VERSION=1.2.1
ARG OPENSSL_VERSION=3.0.22
ARG ZLIB_VERSION=1.3.1
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-apr /opt/forge/ /opt/forge/
COPY --from=dep-apr-dev /opt/forge/ /opt/forge/
COPY --from=dep-apr-util /opt/forge/ /opt/forge/
COPY --from=dep-apr-util-dev /opt/forge/ /opt/forge/
COPY --from=dep-expat /opt/forge/ /opt/forge/
COPY --from=dep-expat-dev /opt/forge/ /opt/forge/
COPY --from=dep-pcre2 /opt/forge/ /opt/forge/
COPY --from=dep-pcre2-dev /opt/forge/ /opt/forge/
COPY --from=dep-brotli /opt/forge/ /opt/forge/
COPY --from=dep-brotli-dev /opt/forge/ /opt/forge/
COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${APACHE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Apache-2.0" \
    --dep "apr@${APR_VERSION}-r1" \
    --dep "apr-util@${APRUTIL_VERSION}-r1" \
    --dep "pcre2@${PCRE2_VERSION}-r1" \
    --dep "brotli@${BROTLI_VERSION}-r1" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --var "APACHE_VERSION=${APACHE_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-apache" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-apache-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
