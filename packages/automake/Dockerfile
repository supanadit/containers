# Source-built GNU Automake OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
#
# share/aclocal (aclocal's macro directory) is runtime payload: autoreconf needs
# it in every consumer. forge 1.5.1 no longer classifies "aclocal" as a dev path.
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG M4_IMAGE=localhost/pkg-m4:1.4.21-r1
ARG PERL_IMAGE=localhost/pkg-perl:5.42.3-r1
ARG AUTOCONF_IMAGE=localhost/pkg-autoconf:2.73-r1

FROM ${M4_IMAGE} AS dep-m4
FROM ${PERL_IMAGE} AS dep-perl
FROM ${AUTOCONF_IMAGE} AS dep-autoconf

FROM ${BASE_ADAM_IMAGE} AS build

ARG AUTOMAKE_VERSION=1.20
ARG M4_VERSION=1.4.21
ARG PERL_VERSION=5.42.3
ARG AUTOCONF_VERSION=2.73
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-m4 /opt/forge/ /opt/forge/
COPY --from=dep-perl /opt/forge/ /opt/forge/
COPY --from=dep-autoconf /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${AUTOMAKE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-2.0-or-later" \
    --dep "m4@${M4_VERSION}-r1" \
    --dep "perl@${PERL_VERSION}-r1" \
    --dep "autoconf@${AUTOCONF_VERSION}-r1" \
    --var "AUTOMAKE_VERSION=${AUTOMAKE_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-automake" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-automake-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
