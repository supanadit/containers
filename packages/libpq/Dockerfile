# Source-built PostgreSQL client library OCI package images (targets: runtime, dev).
# syntax=docker/dockerfile:1.6
ARG BASE_ADAM_IMAGE=localhost/base/v1/adam:r4
ARG PKGCONF_IMAGE=localhost/pkg/v1/pkgconf:3.0.11-r1
ARG OPENSSL_IMAGE=localhost/pkg/v1/openssl:3.0.22-r1
ARG OPENSSL_DEV_IMAGE=localhost/pkg/v1/openssl:3.0.22-dev-r1
ARG BISON_IMAGE=localhost/pkg/v1/bison:3.8.2-r1
ARG FLEX_IMAGE=localhost/pkg/v1/flex:2.6.4-r1
ARG PERL_IMAGE=localhost/pkg/v1/perl:5.42.3-r1
ARG M4_IMAGE=localhost/pkg/v1/m4:1.4.21-r1

FROM ${PKGCONF_IMAGE} AS dep-pkgconf
FROM ${OPENSSL_IMAGE} AS dep-openssl
FROM ${OPENSSL_DEV_IMAGE} AS dep-openssl-dev
FROM ${BISON_IMAGE} AS dep-bison
FROM ${FLEX_IMAGE} AS dep-flex
FROM ${PERL_IMAGE} AS dep-perl
FROM ${M4_IMAGE} AS dep-m4

FROM ${BASE_ADAM_IMAGE} AS build

ARG LIBPQ_VERSION=18.7
ARG PKGCONF_VERSION=3.0.11
ARG OPENSSL_VERSION=3.0.22
ARG PERL_VERSION=5.42.3
ARG M4_VERSION=1.4.21
ARG TARGETARCH=amd64
ARG ABI=v1

COPY --from=dep-pkgconf /opt/forge/ /opt/forge/
COPY --from=dep-openssl /opt/forge/ /opt/forge/
COPY --from=dep-openssl-dev /opt/forge/ /opt/forge/
COPY --from=dep-bison /opt/forge/ /opt/forge/
COPY --from=dep-flex /opt/forge/ /opt/forge/
COPY --from=dep-perl /opt/forge/ /opt/forge/
COPY --from=dep-m4 /opt/forge/ /opt/forge/
RUN /sbin/ldconfig

COPY forge.toml /opt/forge.toml

RUN forge pack --verbose \
    --out /pkg \
    --version "${LIBPQ_VERSION}" \
    --arch "${TARGETARCH}" \
    --abi "${ABI}" \
    --license "PostgreSQL" \
    --dep "openssl@${OPENSSL_VERSION}-r1" \
    --dep "perl@${PERL_VERSION}-r1" \
    --dep "m4@${M4_VERSION}-r1" \
    --var "LIBPQ_VERSION=${LIBPQ_VERSION}" \
    /opt/forge.toml \
    && mkdir -p /pkg/dev

FROM scratch AS runtime
LABEL org.opencontainers.image.title="pkg-libpq" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/runtime/ /

FROM scratch AS dev
LABEL org.opencontainers.image.title="pkg-libpq-dev" \
    org.opencontainers.image.source=https://github.com/supanadit/containers
COPY --from=build /pkg/dev/ /
