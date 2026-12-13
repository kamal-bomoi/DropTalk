FROM node:26-trixie-slim AS base

ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0

RUN npm install -g corepack@0.37.0 && corepack enable

FROM base AS builder

WORKDIR /app
COPY . .
RUN yarn dlx turbo@2.11.14 prune --scope=server --docker

FROM base AS installer

WORKDIR /app

ENV MEDIASOUP_SKIP_WORKER_PREBUILT_DOWNLOAD="true"

RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
        python3 \
        python3-pip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/out/json/ .
COPY --from=builder /app/out/yarn.lock ./yarn.lock
RUN yarn install --frozen-lockfile

COPY --from=builder /app/out/full/ .
COPY --from=builder /app/turbo.json ./turbo.json
RUN yarn server:build

RUN yarn workspaces focus --production --all

FROM node:26-trixie-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=installer --chown=node:node /app/apps/server/package.json ./package.json
COPY --from=installer --chown=node:node /app/apps/server/dist ./dist
COPY --from=installer --chown=node:node /app/node_modules ./node_modules

USER node

HEALTHCHECK --interval=30s --timeout=3s --start-period=25s --retries=3 \
    CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 2300) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "--import", "./dist/instrument.js", "./dist/index.js"]
