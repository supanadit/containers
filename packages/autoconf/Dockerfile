# Source-built GNU Autoconf OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG M4_IMAGE=localhost/pkg-m4:1.4.21-r1
ARG PERL_IMAGE=localhost/pkg-perl:5.42.3-r1

FROM ${M4_IMAGE} AS dep-m4
FROM ${PERL_IMAGE} AS dep-perl

FROM ${BASE_ADAM_IMAGE} AS build

ARG AUTOCONF_VERSION=2.73
ARG M4_VERSION=1.4.21
ARG PERL_VERSION=5.42.3
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-m4 /opt/forge/ /opt/forge/
COPY --from=dep-perl /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${AUTOCONF_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-3.0-or-later" \
    --dep "m4@${M4_VERSION}-r1" \
    --dep "perl@${PERL_VERSION}-r1" \
    --var "AUTOCONF_VERSION=${AUTOCONF_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-autoconf" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-autoconf-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
