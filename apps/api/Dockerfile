FROM node:20-alpine AS base

RUN corepack enable

WORKDIR /app

# -----------------------------
# Dependencies
# -----------------------------
FROM base AS dependencies

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./

COPY apps/api/package.json apps/api/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/tsconfig/package.json packages/tsconfig/package.json
COPY packages/eslint-config/package.json packages/eslint-config/package.json

RUN pnpm install --frozen-lockfile

# -----------------------------
# Build
# -----------------------------
FROM dependencies AS builder

COPY packages/types packages/types
COPY packages/tsconfig packages/tsconfig
COPY packages/eslint-config packages/eslint-config
COPY apps/api apps/api

RUN pnpm --filter @restaurant/types build
RUN pnpm --filter @restaurant/api build

# Create a standalone production directory
RUN pnpm --filter @restaurant/api deploy --prod --legacy /app/deploy

# -----------------------------
# Production
# -----------------------------
FROM node:20-alpine AS production

ENV NODE_ENV=production

WORKDIR /app

COPY --from=builder /app/deploy ./

EXPOSE 4000

CMD ["node", "dist/main.js"]