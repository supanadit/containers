# Source-built libffi OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r1

FROM ${BASE_ADAM_IMAGE} AS build

ARG LIBFFI_VERSION=3.8.3
ARG TARGETARCH=amd64
ARG ABI=v1

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBFFI_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "MIT" \
    --var "LIBFFI_VERSION=${LIBFFI_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libffi" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libffi-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
