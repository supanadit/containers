# Source-built GNU gettext OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1

FROM ${BASE_ADAM_IMAGE} AS build

ARG GETTEXT_VERSION=1.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --no-dev \
    --out /pkg \
    --version "${GETTEXT_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-3.0-or-later" \
    --var "GETTEXT_VERSION=${GETTEXT_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-gettext" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-gettext-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
