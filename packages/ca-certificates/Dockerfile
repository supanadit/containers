# Mozilla CA root certificate bundle OCI package image (target: runtime). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1

FROM ${BASE_ADAM_IMAGE} AS fetch
ADD --chmod=0644 https://curl.se/ca/cacert.pem /cacert.pem

FROM ${BASE_ADAM_IMAGE} AS build

ARG CACERT_VERSION=2026-12-01
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=fetch /cacert.pem /tmp/cacert.pem
COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --no-dev \
    --out /pkg \
    --version "${CACERT_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "MPL-2.0" \
    --var "CACERT_VERSION=${CACERT_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-ca-certificates" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-ca-certificates-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
