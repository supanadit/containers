# Source-built libpng OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG ZLIB_DEV_IMAGE=localhost/pkg/v1/zlib:1.3.1-dev-r1
ARG ZLIB_IMAGE=localhost/pkg/v1/zlib:1.3.1-r1


FROM ${ZLIB_IMAGE} AS dep-zlib

FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev

FROM ${BASE_ADAM_IMAGE} AS build

ARG LIBPNG_VERSION=1.6.50
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-zlib /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBPNG_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Libpng" \
    --dep "zlib@1.3.1-r1" \
    --var "LIBPNG_VERSION=${LIBPNG_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libpng" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libpng-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
