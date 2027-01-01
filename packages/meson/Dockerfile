# Source-built Meson OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1
ARG PYTHON_IMAGE=localhost/pkg-python:3.13.18-r1
ARG OPENSSL_IMAGE=localhost/pkg-openssl:3.0.22-r1
ARG ZLIB_IMAGE=localhost/pkg-zlib:1.3.1-r1
ARG BZIP2_IMAGE=localhost/pkg-bzip2:1.0.8-r1
ARG NCURSES_IMAGE=localhost/pkg-ncurses:6.6-r1
ARG READLINE_IMAGE=localhost/pkg-readline:8.3-r1
ARG SQLITE_IMAGE=localhost/pkg-sqlite:3.55.0-r1
ARG LIBFFI_IMAGE=localhost/pkg-libffi:3.8.3-r1
ARG LIBUUID_IMAGE=localhost/pkg-libuuid:2.41-r1
ARG EXPAT_IMAGE=localhost/pkg-expat:2.11.0-r1

# Meson is a pure build tool: runtime and dev are the same payload.
# Without --no-dev, forge's isDevPath() sends any path segment named "cmake"
# to the dev tree, which strips mesonbuild/cmake/ and breaks every project
# that resolves dependencies (ModuleNotFoundError: mesonbuild.cmake).
FROM ${PYTHON_IMAGE} AS dep-python
FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${ZLIB_IMAGE} AS dep-zlib
FROM ${BZIP2_IMAGE} AS dep-bzip2
FROM ${NCURSES_IMAGE} AS dep-ncurses
FROM ${READLINE_IMAGE} AS dep-readline
FROM ${SQLITE_IMAGE} AS dep-sqlite
FROM ${LIBFFI_IMAGE} AS dep-libffi
FROM ${LIBUUID_IMAGE} AS dep-libuuid
FROM ${EXPAT_IMAGE} AS dep-expat

FROM ${BASE_ADAM_IMAGE} AS build

ARG MESON_VERSION=1.13.1
ARG PYTHON_VERSION=3.13.18
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-zlib /opt/forge/ /opt/forge/
COPY --from=dep-bzip2 /opt/forge/ /opt/forge/
COPY --from=dep-ncurses /opt/forge/ /opt/forge/
COPY --from=dep-readline /opt/forge/ /opt/forge/
COPY --from=dep-sqlite /opt/forge/ /opt/forge/
COPY --from=dep-libffi /opt/forge/ /opt/forge/
COPY --from=dep-libuuid /opt/forge/ /opt/forge/
COPY --from=dep-expat /opt/forge/ /opt/forge/
COPY --from=dep-python /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --no-dev \
    --out /pkg \
    --version "${MESON_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Apache-2.0" \
    --dep "python@${PYTHON_VERSION}-r1" \
    --var "MESON_VERSION=${MESON_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-meson" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-meson-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
