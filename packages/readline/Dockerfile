# Source-built readline OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1
ARG NCURSES_IMAGE=localhost/pkg-ncurses:6.6-r1
ARG NCURSES_DEV_IMAGE=localhost/pkg-ncurses:6.6-dev-r1

FROM ${NCURSES_IMAGE} AS dep-ncurses
FROM ${NCURSES_DEV_IMAGE} AS dep-ncurses-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG READLINE_VERSION=8.3
ARG NCURSES_VERSION=6.6
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-ncurses /opt/forge/ /opt/forge/
COPY --from=dep-ncurses-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${READLINE_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "GPL-3.0-or-later" \
    --dep "ncurses@${NCURSES_VERSION}-r1" \
    --var "READLINE_VERSION=${READLINE_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-readline" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-readline-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
