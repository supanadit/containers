# Source-built IANA time zone database OCI package images (targets: runtime, dev).
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4

FROM ${BASE_ADAM_IMAGE} AS build

ARG TZDATA_VERSION=2026f
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${TZDATA_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Public-Domain" \
    --var "TZDATA_VERSION=${TZDATA_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-tzdata" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-tzdata-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
