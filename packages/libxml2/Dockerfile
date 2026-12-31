# Source-built libxml2 OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1

FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG LIBXML2_VERSION=2.15.4
ARG ZLIB_VERSION=1.3.1
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBXML2_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "MIT" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --var "LIBXML2_VERSION=${LIBXML2_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libxml2" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libxml2-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
