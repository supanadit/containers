# Source-built procps-ng OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG PKGCONF_IMAGE=localhost/pkg/v1/pkgconf:3.0.11-r1
ARG NCURSES_IMAGE=localhost/pkg/v1/ncurses:6.6-r1
ARG NCURSES_DEV_IMAGE=localhost/pkg/v1/ncurses:6.6-dev-r1

FROM ${PKGCONF_IMAGE} AS dep-pkgconf
FROM ${NCURSES_IMAGE} AS dep-ncurses
FROM ${NCURSES_DEV_IMAGE} AS dep-ncurses-dev

FROM ${BASE_ADAM_IMAGE} AS build

ARG PROCPS_VERSION=4.0.5
ARG PKGCONF_VERSION=3.0.11
ARG NCURSES_VERSION=6.6
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-pkgconf /opt/forge/ /opt/forge/
COPY --from=dep-ncurses /opt/forge/ /opt/forge/
COPY --from=dep-ncurses-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${PROCPS_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-2.0-or-later" \
    --dep "pkgconf@${PKGCONF_VERSION}-r1" \
    --dep "ncurses@${NCURSES_VERSION}-r1" \
    --var "PROCPS_VERSION=${PROCPS_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-procps" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-procps-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
