ARG NODE_VERSION=20.18.1
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

COPY . .

# Vite inlines these at build time, so they have to exist before `pnpm build`, not at run time
ARG VITE_UMAMI_WEBSITE_ID
ARG VITE_SENTRY_DSN
# Not secrets: they name where the source maps go. The auth token is a build secret instead, so
# it never lands in an image layer. Without it the build skips the upload.
ARG SENTRY_ORG
ARG SENTRY_PROJECT
ARG SENTRY_RELEASE

RUN --mount=type=secret,id=sentry_auth_token \
    npm install -g pnpm@9 && pnpm install \
    && SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" pnpm build

FROM caddy:2-alpine

COPY --from=build /usr/src/app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 3000
