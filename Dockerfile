ARG NODE_VERSION=20.18.1
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

COPY . .

# Vite inlines these at build time, so they have to exist before `pnpm build`, not at run time
ARG VITE_UMAMI_WEBSITE_ID
ARG VITE_SENTRY_DSN
# The commit SHA, shared by the source map upload and Sentry.init so events match their maps
ARG VITE_SENTRY_RELEASE

# Build secrets never land in an image layer. If any is missing the build skips the upload.
RUN --mount=type=secret,id=sentry_auth_token \
    --mount=type=secret,id=sentry_org \
    --mount=type=secret,id=sentry_project \
    npm install -g pnpm@9 && pnpm install \
    && SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null || true)" \
    SENTRY_ORG="$(cat /run/secrets/sentry_org 2>/dev/null || true)" \
    SENTRY_PROJECT="$(cat /run/secrets/sentry_project 2>/dev/null || true)" \
    pnpm build

FROM caddy:2-alpine

COPY --from=build /usr/src/app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 3000
