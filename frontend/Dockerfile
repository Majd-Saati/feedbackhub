# Builds the web app, and serves it with nginx as a regular user.
# The same image runs in every environment, because its addresses come from
# environment variables when it starts:
#   API_URL       address of the API in the browser, like https://example.com/api
#   KEYCLOAK_URL  address of Keycloak in the browser

FROM node:24-alpine AS build
WORKDIR /app
# Dependencies first, so code changes do not install them again.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci --ignore-scripts --no-audit --no-fund
COPY . .
# Fewer workers need less memory, so the build also fits on a small computer.
ENV NG_BUILD_MAX_WORKERS=2
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30.6-alpine
ENV KEYCLOAK_REALM=feedbackhub KEYCLOAK_CLIENT_ID=feedbackhub-web
COPY nginx/default.conf.template /etc/nginx/templates/
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html
EXPOSE 8080
