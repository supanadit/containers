# Source-built GNU MP bignum library OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG M4_IMAGE=localhost/pkg/v1/m4:1.4.21-r1


FROM ${M4_IMAGE} AS dep-m4

FROM ${BASE_ADAM_IMAGE} AS build

ARG GMP_VERSION=6.3.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-m4 /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${GMP_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "LGPL-3.0-or-later" \
    --dep "m4@1.4.21-r1" \
    --var "GMP_VERSION=${GMP_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-gmp" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-gmp-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
