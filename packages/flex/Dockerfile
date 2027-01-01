# Source-built Flex OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG M4_IMAGE=localhost/pkg-m4:1.4.21-r1

FROM ${M4_IMAGE} AS dep-m4

FROM ${BASE_ADAM_IMAGE} AS build

ARG FLEX_VERSION=2.6.4
ARG M4_VERSION=1.4.21
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-m4 /opt/forge/ /opt/forge/

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${FLEX_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-2-Clause" \
    --dep "m4@${M4_VERSION}-r1" \
    --var "FLEX_VERSION=${FLEX_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-flex" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-flex-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
