# Source-built CPython OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg-openssl:3.0.22-dev-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG ZLIB_DEV_IMAGE=localhost/pkg-zlib:1.3.1-dev-r1
ARG BZIP2_IMAGE=localhost/pkg-bzip2:1.0.8-r1
ARG BZIP2_DEV_IMAGE=localhost/pkg-bzip2:1.0.8-dev-r1
ARG NCURSES_IMAGE=localhost/pkg-ncurses:6.6-r1
ARG NCURSES_DEV_IMAGE=localhost/pkg-ncurses:6.6-dev-r1
ARG READLINE_IMAGE=localhost/pkg-readline:8.3-r1
ARG READLINE_DEV_IMAGE=localhost/pkg-readline:8.3-dev-r1
ARG SQLITE_IMAGE=localhost/pkg-sqlite:3.55.0-r1
ARG SQLITE_DEV_IMAGE=localhost/pkg-sqlite:3.55.0-dev-r1
ARG LIBFFI_IMAGE=localhost/pkg-libffi:3.8.3-r1
ARG LIBFFI_DEV_IMAGE=localhost/pkg-libffi:3.8.3-dev-r1
ARG LIBUUID_IMAGE=localhost/pkg-libuuid:2.41-r1
ARG LIBUUID_DEV_IMAGE=localhost/pkg-libuuid:2.41-dev-r1
ARG EXPAT_IMAGE=localhost/pkg-expat:2.11.0-r1
ARG EXPAT_DEV_IMAGE=localhost/pkg-expat:2.11.0-dev-r1
ARG PKGCONF_IMAGE=localhost/pkg-pkgconf:3.0.11-r1

FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${ZLIB_DEV_IMAGE} AS dep-zlib-dev
FROM ${BZIP2_IMAGE} AS dep-bzip2
FROM ${BZIP2_DEV_IMAGE} AS dep-bzip2-dev
FROM ${NCURSES_IMAGE} AS dep-ncurses
FROM ${NCURSES_DEV_IMAGE} AS dep-ncurses-dev
FROM ${READLINE_IMAGE} AS dep-readline
FROM ${READLINE_DEV_IMAGE} AS dep-readline-dev
FROM ${SQLITE_IMAGE} AS dep-sqlite
FROM ${SQLITE_DEV_IMAGE} AS dep-sqlite-dev
FROM ${LIBFFI_IMAGE} AS dep-libffi
FROM ${LIBFFI_DEV_IMAGE} AS dep-libffi-dev
FROM ${LIBUUID_IMAGE} AS dep-libuuid
FROM ${LIBUUID_DEV_IMAGE} AS dep-libuuid-dev
FROM ${EXPAT_IMAGE} AS dep-expat
FROM ${EXPAT_DEV_IMAGE} AS dep-expat-dev
FROM ${PKGCONF_IMAGE} AS dep-pkgconf

FROM ${BASE_ADAM_IMAGE} AS build

ARG PYTHON_VERSION=3.13.18
ARG OPENSSL_VERSION=3.0.22
ARG ZLIB_VERSION=1.3.1
ARG BZIP2_VERSION=1.0.8
ARG NCURSES_VERSION=6.6
ARG READLINE_VERSION=8.3
ARG SQLITE_VERSION=3.55.0
ARG LIBFFI_VERSION=3.8.3
ARG LIBUUID_VERSION=2.41
ARG EXPAT_VERSION=2.11.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-zlib-dev /opt/forge/ /opt/forge/
COPY --from=dep-bzip2 /opt/forge/ /opt/forge/
COPY --from=dep-bzip2-dev /opt/forge/ /opt/forge/
COPY --from=dep-ncurses /opt/forge/ /opt/forge/
COPY --from=dep-ncurses-dev /opt/forge/ /opt/forge/
COPY --from=dep-readline /opt/forge/ /opt/forge/
COPY --from=dep-readline-dev /opt/forge/ /opt/forge/
COPY --from=dep-sqlite /opt/forge/ /opt/forge/
COPY --from=dep-sqlite-dev /opt/forge/ /opt/forge/
COPY --from=dep-libffi /opt/forge/ /opt/forge/
COPY --from=dep-libffi-dev /opt/forge/ /opt/forge/
COPY --from=dep-libuuid /opt/forge/ /opt/forge/
COPY --from=dep-libuuid-dev /opt/forge/ /opt/forge/
COPY --from=dep-expat /opt/forge/ /opt/forge/
COPY --from=dep-expat-dev /opt/forge/ /opt/forge/
COPY --from=dep-pkgconf /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${PYTHON_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "PSF-2.0" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "zlib@${ZLIB_VERSION}-r1" \
    --dep "bzip2@${BZIP2_VERSION}-r1" \
    --dep "ncurses@${NCURSES_VERSION}-r1" \
    --dep "readline@${READLINE_VERSION}-r1" \
    --dep "sqlite@${SQLITE_VERSION}-r1" \
    --dep "libffi@${LIBFFI_VERSION}-r1" \
    --dep "libuuid@${LIBUUID_VERSION}-r1" \
    --dep "expat@${EXPAT_VERSION}-r1" \
    --var "PYTHON_VERSION=${PYTHON_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-python" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-python-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
