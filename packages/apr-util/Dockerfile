# Source-built APR-util OCI package images (targets: runtime, dev). Zero apt, zero raw shell.
# syntax=docker/dockerfile:1.6
ARG BASE_FORGE_IMAGE=localhost/base/v1/forge:1.4.0-r1
ARG APR_IMAGE=localhost/pkg-apr:1.7.6-r1
ARG APR_DEV_IMAGE=localhost/pkg-apr:1.7.6-dev-r1
ARG EXPAT_IMAGE=localhost/pkg-expat:2.11.0-r1
ARG EXPAT_DEV_IMAGE=localhost/pkg-expat:2.11.0-dev-r1

FROM ${APR_IMAGE} AS dep-apr
FROM ${APR_DEV_IMAGE} AS dep-apr-dev
FROM ${EXPAT_IMAGE} AS dep-expat
FROM ${EXPAT_DEV_IMAGE} AS dep-expat-dev

FROM ${BASE_FORGE_IMAGE} AS build

ARG APRUTIL_VERSION=1.6.5
ARG APR_VERSION=1.7.6
ARG EXPAT_VERSION=2.11.0
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-apr /opt/forge/ /opt/forge/
COPY --from=dep-apr-dev /opt/forge/ /opt/forge/
COPY --from=dep-expat /opt/forge/ /opt/forge/
COPY --from=dep-expat-dev /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${APRUTIL_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "Apache-2.0" \
    --dep "apr@${APR_VERSION}-r1" \
    --dep "expat@${EXPAT_VERSION}-r1" \
    --var "APRUTIL_VERSION=${APRUTIL_VERSION}" \
    /opt/forge.toml

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-apr-util" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-apr-util-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
