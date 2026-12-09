# The whole site in one image: the built website, the server renderer and the
# API. Data (database, attachments, backups) lives in the /data volume.
#
#   docker compose up -d --build        (see docker-compose.yml and the README)

# ---- Build -----------------------------------------------------------------
FROM node:24-slim AS build
WORKDIR /app

COPY client/package.json client/package-lock.json client/
RUN cd client && npm ci
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev

COPY shared shared
COPY client client
RUN cd client && npm run build

# ---- Run -------------------------------------------------------------------
FROM node:24-slim
ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data
WORKDIR /app

# Only what the server needs at runtime: no client dependencies, no sources
# beyond the server's own (Node runs its TypeScript directly).
COPY --from=build /app/shared shared
COPY --from=build /app/client/dist client/dist
COPY --from=build /app/client/dist-ssr client/dist-ssr
COPY --from=build /app/server/node_modules server/node_modules
COPY server/package.json server/
COPY server/src server/src

RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
WORKDIR /app/server

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:8080/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "src/index.ts"]
