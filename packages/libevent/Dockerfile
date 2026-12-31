# Source-built libevent OCI package images (targets: runtime, dev). Zero apt.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1

FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG LIBEVENT_VERSION=2.1.12
ARG OPENSSL_VERSION=3.0.22
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBEVENT_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "BSD-3-Clause" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --var "LIBEVENT_VERSION=${LIBEVENT_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libevent" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libevent-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
