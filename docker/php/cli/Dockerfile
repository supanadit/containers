# Layered PHP CLI runtime on php-fpm for long-running PHP workers, daemons,
# queues, and async PHP servers (ReactPHP, AMPHP, Laravel Horizon/Queue,
# Symfony Messenger, Composer/PIE tooling).
#
# Inherits PHP, core + prebuilt PECL extensions (including pcntl & sockets),
# Composer, PIE, apt, ezx, and /opt/container/lib/php-fpm/ from php-fpm.
# syntax=docker/dockerfile:1.6
ARG PHP_FPM_IMAGE=ghcr.io/supanadit/containers/php-fpm:8.3.38-r0.0.2
FROM ${PHP_FPM_IMAGE} AS runtime

ARG BUILD_DATE
ARG VCS_REF

LABEL org.opencontainers.image.created=$BUILD_DATE \
    org.opencontainers.image.revision=$VCS_REF \
    org.opencontainers.image.title="PHP CLI Worker & Async Runtime" \
    org.opencontainers.image.description="Opinionated PHP CLI container for ReactPHP, AMPHP, queue workers, and schedulers, supervised by ezx" \
    org.opencontainers.image.authors="Supan Adit Pratama <email@supanadit.com>" \
    org.opencontainers.image.source=https://github.com/supanadit/containers

COPY entrypoint.d/ /opt/container/entrypoint.d/

RUN mkdir -p /opt/containers/data /opt/containers/config /opt/containers/logs/php-cli /opt/containers/run /var/www/html \
    && chown -R www-data:www-data /opt/container /opt/containers /var/www/html \
    && chmod -R 755 /opt/container

WORKDIR /var/www/html

STOPSIGNAL SIGTERM

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -fsS "http://${EZX_HEALTH_ADDR}/health/comprehensive" | grep -q '"healthy":true' || exit 1

ENTRYPOINT ["/usr/local/bin/ezx", "bootstrap", "/opt/container/entrypoint.d/bootstrap/main.js"]
