# Restaurant & Cafe Ordering System

Production-ready monorepo for restaurant ordering and management.

## Stack

- **Customer app** (`apps/web`) — Next.js, Persian RTL UI
- **Admin dashboard** (`apps/dashboard`) — Next.js, Persian RTL UI
- **API** (`apps/api`) — NestJS, PostgreSQL, TypeORM, JWT
- **Shared packages** — `@restaurant/types`, `@restaurant/ui`

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker (for PostgreSQL)

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment file
cp .env.example .env

# 3. Start PostgreSQL
docker compose up -d

# 4. Seed database (creates admin user + Persian menu)
pnpm --filter @restaurant/api seed

# 5. Run all apps
pnpm dev
```

## URLs

| App | URL |
|-----|-----|
| Customer menu | http://localhost:3000 |
| Admin dashboard | http://localhost:3001 |
| API | http://localhost:4000/api |

## Default Admin Login

- **Email:** `admin@restaurant.local`
- **Password:** `Admin123!`

## Scripts

```bash
pnpm dev          # Start all apps in dev mode
pnpm build        # Build all packages
pnpm lint         # Lint all packages
pnpm typecheck    # TypeScript check
pnpm test         # Run tests
```

## Project Structure

```
restaurant-system/
├── apps/
│   ├── web/           # Customer ordering app
│   ├── dashboard/     # Admin dashboard
│   └── api/           # NestJS REST API
├── packages/
│   ├── types/         # Shared TypeScript types
│   └── ui/            # Shared UI components
├── docker-compose.yml
└── turbo.json
```

## Features

### Customer (P0)
- Persian RTL menu with categories
- Cart with session persistence
- Checkout with online payment & POS/card reader
- Order confirmation

### Admin (P0)
- JWT authentication (ADMIN / STAFF roles)
- Order management with status workflow
- Menu & category CRUD
- Revenue analytics with charts
- Restaurant settings

### Business Rules
- Order totals calculated server-side
- Historical order prices preserved
- Validated order status transitions
- Payment abstraction (Zarinpal + mock sandbox)
- Revenue = COMPLETED orders with PAID payment

## Environment Variables

See `.env.example` for all configuration options.

## Payment

Online payments use a provider abstraction. Without `PAYMENT_MERCHANT_ID`, the API runs in **mock payment mode** for development — orders redirect to a local callback that simulates success.

For production, configure Zarinpal credentials in `.env`.

## License

Private — all rights reserved.
