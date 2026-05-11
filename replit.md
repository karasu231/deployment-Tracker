# Deployment Tracker

A membership management app for UERSC/DRRRC staff, featuring QR code-based member credentials, a built-in scanner, and role-based staff login.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/member-qr run dev` — run the frontend (Vite dev server)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — session signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + express-session + bcryptjs
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite, wouter routing, shadcn/ui, TanStack Query
- QR: qrcode (generate) + html5-qrcode (scan)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — DB schema (members, staff tables)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all endpoints)
- `lib/api-client-react/src/` — Generated React Query hooks + custom fetch
- `lib/api-zod/src/` — Generated Zod schemas
- `artifacts/api-server/src/` — Express API (routes, seed, session auth)
- `artifacts/member-qr/src/` — React frontend (pages, components, auth context)

## Architecture decisions

- Contract-first API: OpenAPI spec drives codegen for both Zod validators (server) and React Query hooks (client).
- Session auth via express-session + bcryptjs: Staff log in with role name + PIN; session cookie persists for 8 hours.
- Staff auto-seeded on first startup if the staff table is empty (see `artifacts/api-server/src/seed.ts`).
- `credentials: "include"` is set globally in the custom fetch client so session cookies always travel with requests.
- Auth context split across two files (`contexts/auth-context.tsx` for the Provider, `hooks/use-auth.ts` for the hook) to satisfy Vite Fast Refresh rules.

## Product

- **Login**: Staff pick their role (Commander, Operations Chief, Logistics Officer, Secretary) and enter a 4-digit PIN.
- **Dashboard**: Overview stats (total/VIP/Premium/recent), organization breakdown (UERSC/DRRRC/BOTH), recent registrations.
- **Directory**: Searchable, filterable member table with tier and organization filters. Mobile card view + desktop table view.
- **Register Member**: Form that generates a unique QR code credential on submission.
- **Scan QR**: Camera-based scanner verifies member credentials in real time (ACCESS GRANTED / ACCESS DENIED).
- **Hamburger nav**: Slide-in drawer with role badge and sign-out button.

## Staff PINs (default seed)

| Role              | PIN  |
|-------------------|------|
| Commander         | 1111 |
| Operations Chief  | 2222 |
| Logistics Officer | 3333 |
| Secretary         | 4444 |

## User preferences

- Organization field options: UERSC, DRRRC, BOTH
- No memberRole on members — roles belong to staff only
- App name: "Deployment Tracker"

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before touching frontend code.
- Staff seed only runs once (when the staff table is empty). To re-seed, clear the staff table first.
- `pnpm --filter @workspace/db run push-force` is needed if a schema change drops a column (Drizzle will prompt for confirmation otherwise).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
