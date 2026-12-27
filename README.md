# Pharmacy CRM & Business Management System

A complete full-stack pharmacy CRM covering **CRM & Leads, Customers, Marketing & SEO, Products & Knowledge Base, Brands, Inventory, Compliance/SOP, Training, Government Handling, Reports & Analytics, and System Settings** — with JWT auth and 3-tier RBAC (Owner / Manager / Employee).

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Next.js Route Handlers (REST API), Zod validation
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT (httpOnly cookie) + bcrypt password hashing + role-based access control
- **AI:** OpenAI wrapper with graceful template fallback when `OPENAI_API_KEY` is unset

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL and JWT_SECRET

# 3. Start PostgreSQL (option A: Docker)
docker compose up -d db
# (option B: use any hosted Postgres e.g. Neon/Supabase and set DATABASE_URL)

# 4. Run migrations & seed
npx prisma migrate dev
npx prisma db seed

# 5. Run the app
npm run dev
```

Open http://localhost:3000

## Demo Logins

| Role     | Email                  | Password     | Access                                        |
|----------|------------------------|--------------|-----------------------------------------------|
| Owner    | owner@pharmacy.com     | `Owner@123`  | All 12 modules, user & role management        |
| Manager  | manager@pharmacy.com   | `Manager@123`| Leads, customers, marketing, inventory, reports|
| Employee | employee@pharmacy.com  | `Employee@123`| Own leads/tasks, products KB, training only   |
| Employee | employee2@pharmacy.com | `Employee@123`| Same as above                                 |

## Lead Webhooks (5 Sources)

All lead sources funnel into one pipeline. Configure these endpoints in Meta Lead Ads / Google Ads / your website:

```
POST /api/leads/webhook
{ "name": "...", "phone": "...", "email": "...", "source": "FACEBOOK|INSTAGRAM|GOOGLE_ADS|WEBSITE|MANUAL", "requirement": "..." }
```

- `source` may also be inferred via `"platform": "facebook|instagram|google|website"`.
- New webhook leads are **auto round-robin assigned** to the least-loaded active employee and move to `ASSIGNED`.

## Pipeline Stages

`NEW → ASSIGNED → CONTACTED → FOLLOW_UP → NEGOTIATION → CONVERTED`

Quick actions per lead: Call / WhatsApp / Email log (auto-advances to CONTACTED), Add Note, Add Follow-up Reminder, Reassign (Manager+), Convert to Customer (auto-creates a Customer record).

## RBAC Summary

- **Owner:** everything, including users/roles, compliance documents, system settings.
- **Manager:** team/lead management, campaigns, SEO, inventory, licences view, reports, government log.
- **Employee:** only assigned leads & follow-ups, linked customers, product knowledge base, own training/quizzes.

Enforced both in the UI (role-filtered navigation) and on every API route (`requireRole`).

## Useful Commands

```bash
npm run dev          # dev server
npm run build        # production build
npm run typecheck    # tsc --noEmit
npm run db:studio    # Prisma Studio
npm run db:seed      # re-seed demo data
```

## Project Structure

```
app/
  (app)/             # authenticated pages (12 modules)
  api/               # REST route handlers
  login/             # sign-in page
components/          # AppShell (sidebar/header/theme), UI primitives
lib/                 # prisma, auth (JWT), rbac, ai (OpenAI wrapper)
prisma/
  schema.prisma      # full relational schema (20+ models)
  seed.ts            # realistic Indian pharmacy demo data
```

## Environment Variables

See `.env.example`. Never commit `.env` — it is gitignored.
