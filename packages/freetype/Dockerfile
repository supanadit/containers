# Source-built FreeType OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG LIBPNG_IMAGE=localhost/pkg/v1/libpng:1.6.50-r1
ARG LIBPNG_DEV_IMAGE=localhost/pkg/v1/libpng:1.6.50-dev-r1

FROM ${LIBPNG_IMAGE} AS dep-libpng
FROM ${LIBPNG_DEV_IMAGE} AS dep-libpng-dev

FROM ${BASE_ADAM_IMAGE} AS build

ARG FREETYPE_VERSION=2.14.1
ARG TARGETARCH=amd64
ARG ABI=v1
COPY --from=dep-libpng /opt/forge/ /opt/forge/
COPY --from=dep-libpng-dev /opt/forge/ /opt/forge/

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${FREETYPE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "FTL" \
    --dep "libpng@1.6.50-r1" \
    --var "FREETYPE_VERSION=${FREETYPE_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-freetype" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-freetype-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
