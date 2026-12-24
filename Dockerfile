FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY astro.config.mjs tsconfig.json ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY package.json ./
COPY api ./api
COPY content ./content
COPY cv ./cv
COPY scripts/server.js ./scripts/server.js
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
# Traefik takes a container that is not healthy out of the site. With only one, a slow machine must not
# count as down: the check opens a socket from bash instead of starting Node, and ten have to fail in a row.
HEALTHCHECK --interval=30s --timeout=60s --retries=10 --start-period=60s --start-interval=2s \
  CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/3000 && printf 'GET /healthz HTTP/1.0\\r\\n\\r\\n' >&3 && read -r _ code _ <&3 && [ \"$code\" = 200 ]"]
CMD ["node", "scripts/server.js"]
