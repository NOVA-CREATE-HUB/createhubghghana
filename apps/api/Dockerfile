# CREATE Hub Ghana API. Build from the repository root (it needs packages/contract):
#   docker build -f apps/api/Dockerfile -t createhub-api .
#   docker run --env-file apps/api/.env.local -e DATABASE_URL=... -p 4000:4000 createhub-api
# On start it applies pending migrations, then serves on API_PORT (default 4000).

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/api/package.json apps/api/
COPY packages/contract/package.json packages/contract/
RUN pnpm install --frozen-lockfile --filter api...
COPY packages/contract packages/contract
COPY apps/api apps/api
RUN pnpm --filter api build \
 && pnpm --filter api deploy --prod --legacy /out \
 && cp -r apps/api/dist apps/api/drizzle /out/

FROM node:24-slim AS runtime
ENV NODE_ENV=production API_PORT=4000 STORAGE_DIR=/app/storage SEED_ASSETS_DIR=/app/seed-assets
WORKDIR /app
COPY --from=build --chown=node:node /out ./
COPY --chown=node:node seed-assets ./seed-assets
RUN mkdir -p /app/storage && chown node:node /app/storage
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.API_PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "node dist/scripts/migrate.js && node dist/src/index.js"]
