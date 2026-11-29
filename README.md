# Rental Management API

[![CI](https://github.com/burkay-erdem/rental-management-api/actions/workflows/ci.yml/badge.svg)](https://github.com/burkay-erdem/rental-management-api/actions/workflows/ci.yml)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

A production-style REST API for landlords and property managers: properties, tenants, leases, automatically generated rent schedules, payments, overdue tracking and income/expense reports.

It's built around how renting actually works in Turkey: amounts in **kuruş**, a yearly rent increase on each contract anniversary (often capped by the 12-month CPI average, TÜFE), and typical landlord costs like *aidat*, *emlak vergisi* and *DASK*.

> Swagger UI is served at **`/docs`** once the app is running.

## Features

- **Multi-tenant by design.** Every document carries an `ownerId`, and every query is scoped to the authenticated user. Owners can never read or link each other's data, and an end-to-end test checks this.
- **Rent schedule generation.** Creating a lease generates every monthly installment up front. It handles due days like the 31st in shorter months, a first month that starts mid-month, and compounded yearly increases rounded to the kuruş.
- **Payment allocation.** A payment is spread over the oldest open installments first. Partial payments and advance payments (`unallocated`) are supported.
- **Overdue tracking.** A daily cron job (06:00 Europe/Istanbul) flags rent as overdue after a configurable grace period and closes expired leases.
- **Conflict rules.** A property can't have two active leases with overlapping dates.
- **Reports.** Monthly income vs. expense with a category breakdown, plus a dashboard with occupancy, this month's expected vs. collected rent, overdue totals and the year-to-date collection rate.
- **Security basics.** JWT auth with a global guard (opt-out via `@Public()`), bcrypt hashing, strict DTO validation (`whitelist` + `forbidNonWhitelisted`), regex-escaped search and validated ObjectIds.
- **Operations.** Multi-stage Docker image running as a non-root user, a `/health` endpoint with a Mongo check, docker-compose, and CI with a real MongoDB service.

## Architecture

```mermaid
flowchart LR
  Client -->|JWT| API[NestJS API]
  subgraph API
    Auth --> Users
    Properties
    Tenants
    Leases -->|generates| Installments
    Payments -->|allocates to| Installments
    Expenses
    Reports
    Job[[Daily overdue job]] --> Installments
    Job --> Leases
  end
  API --> Mongo[(MongoDB)]
```

```
src/
├── auth/            # register, login, global JWT guard
├── properties/      # owner's units
├── tenants/
├── leases/
│   └── rent-schedule.ts        # pure: schedule + yearly increase logic
├── payments/
│   ├── payment-allocation.ts   # pure: oldest-first allocation, status rules
│   └── overdue.job.ts          # daily cron
├── expenses/
├── reports/
│   └── report-builder.ts       # pure: monthly aggregation, collection rate
├── common/          # decorators, pipes
└── config/          # env validation
```

The business rules live in **pure, framework-free modules** (`rent-schedule.ts`, `payment-allocation.ts`, `report-builder.ts`), so they're unit-tested without a database. Services only handle persistence and ownership checks.

## Quick start

### With Docker

```bash
cp .env.example .env            # set JWT_SECRET
docker compose up --build
# API:    http://localhost:3000/api/v1
# Docs:   http://localhost:3000/docs
```

### Locally

```bash
npm install
cp .env.example .env            # point MONGO_URI at a running MongoDB, set JWT_SECRET
npm run start:dev
```

## API overview

All routes except `/health` and `/api/v1/auth/*` require `Authorization: Bearer <token>`.
**All amounts are integers in kuruş**: 25.000,00 TL is `2500000`.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Create an owner account, returns a JWT |
| `POST` | `/api/v1/auth/login` | Log in, returns a JWT |
| `POST` `GET` `PATCH` | `/api/v1/properties[/:id]` | Manage properties (`?city=`, `?includeArchived=`) |
| `POST` `GET` `PATCH` | `/api/v1/tenants[/:id]` | Manage tenants (`?search=`) |
| `POST` `GET` | `/api/v1/leases[/:id]` | Create a lease (generates its rent schedule), list or filter leases |
| `POST` | `/api/v1/leases/:id/terminate` | End a lease early and drop its future unpaid installments |
| `GET` | `/api/v1/installments` | Rent schedule (`?status=&leaseId=&propertyId=&from=&to=`) |
| `GET` | `/api/v1/installments/overdue` | Overdue rent with tenant, property and days late |
| `POST` | `/api/v1/leases/:leaseId/payments` | Record a payment (auto-allocated) |
| `GET` | `/api/v1/payments` | Payment history (`?leaseId=`) |
| `POST` `GET` `DELETE` | `/api/v1/expenses[/:id]` | Landlord expenses |
| `GET` | `/api/v1/reports/dashboard` | Occupancy, this month, overdue, collection rate |
| `GET` | `/api/v1/reports/income-expense?year=2026` | Monthly income/expense report |
| `GET` | `/health` | Liveness and MongoDB status |

### Example: create a lease

```http
POST /api/v1/leases
Authorization: Bearer <token>
Content-Type: application/json

{
  "propertyId": "6750c0e2f1a2b3c4d5e6f701",
  "tenantId":   "6750c0e2f1a2b3c4d5e6f702",
  "startDate":  "2026-06-01",
  "endDate":    "2028-05-31",
  "monthlyRent": 2500000,
  "dueDay": 5,
  "annualIncreasePercent": 33.5,
  "deposit": 5000000
}
```

This creates 24 installments: 25.000 TL a month for the first contract year and 33.375 TL from June 2027.

## Testing

```bash
npm test                 # unit tests (pure domain + service tests with mocked models)
MONGO_URI=mongodb://localhost:27017/rental-test npm test   # also runs the e2e suite
```

The end-to-end suite runs against a real MongoDB in CI. It covers register → property → tenant → lease → overlapping-lease conflict → payment allocation → expense → reports, plus owner isolation and validation.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `MONGO_URI` | — | MongoDB connection string (required) |
| `JWT_SECRET` | — | At least 32 characters (required) |
| `JWT_EXPIRES_IN` | `1d` | Token lifetime |
| `OVERDUE_GRACE_DAYS` | `5` | Days after the due date before rent is flagged overdue |
| `PORT` | `3000` | HTTP port |

## Roadmap

- [ ] Notifications (SMS / e-mail / push) from the daily job
- [ ] Online rent collection via [turkish-payment-gateways](https://github.com/burkay-erdem/turkish-payment-gateways) (PayTR, iyzico, bank virtual POS)
- [ ] Document storage for contracts and receipts
- [ ] Refresh tokens and roles for property-management agencies

## License

MIT © Burkay Erdem
