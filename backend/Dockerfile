# Builds two images from the same code:
#   migrate  updates the database, then stops
#   api      runs the API, without build tools or source code
#
# The caches keep finished downloads, so a build that lost its connection can
# continue. Install scripts are off, because only Prisma's engine needs one.

FROM node:24-alpine AS build
WORKDIR /app
# Dependencies first, so code changes do not install them again.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npx prisma generate && npm run build

FROM build AS migrate
RUN apk add --no-cache openssl
# Downloads the engine that applies migrations.
RUN --mount=type=cache,target=/root/.cache/prisma npm rebuild @prisma/engines
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

FROM node:24-alpine AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
# Prisma's command line tool is an optional peer dependency. The running API only
# needs the generated client, which is part of the build.
RUN --mount=type=cache,target=/root/.npm \
  npm ci --omit=dev --omit=optional --omit=peer --ignore-scripts --no-audit --no-fund

FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=production-dependencies /app/node_modules node_modules
COPY --from=build /app/dist dist
USER node
EXPOSE 3000
# Without npm in between, Node.js receives the stop signal and shuts down cleanly.
CMD ["node", "dist/main"]
