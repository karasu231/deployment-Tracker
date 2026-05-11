# Deployment Tracker

A membership management app for UERSC/DRRRC staff, featuring QR code-based member credentials, a built-in scanner, duty roster management, auto-attendance logging, bulk member import, and role-based staff login.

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
- Validation: Zod, drizzle-zod
- API codegen: Orval (from OpenAPI spec)
- Frontend: React + Vite, wouter routing, shadcn/ui, TanStack Query
- QR: qrcode (generate) + html5-qrcode (scan)
- File import: multer + xlsx (CSV/Excel bulk import)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — DB schema (members, staff, events, duties, attendance tables)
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
- `app.set("trust proxy", 1)` set in app.ts so secure session cookies work through Replit's reverse proxy.

## Product

- **Login**: Staff pick their role (Commander, Operations Chief, Logistics Officer, Secretary) and enter a 4-digit PIN.
- **Dashboard**: Overview stats (total/recent joins/events), organization breakdown (UERSC/DRRRC/BOTH), recent members, upcoming events.
- **Directory**: Searchable, filterable member table with organization filter. Mobile card view + desktop table view. Import button.
- **Register Member**: Form that generates a unique QR code credential on submission.
- **Import Members**: Drag-and-drop CSV/Excel upload. Auto-generates a QR code for each row. Template download available. Required columns: name, email. Optional: phone, organization, notes.
- **Events & Duty Roster**: Create events (name, venue, date). Each event has a duty roster — assign members to time slots with a designation/station. Duty swap feature replaces member in a slot and clears old attendance.
- **Scan QR**: Select an event, then scan a member QR. Checks if the member has a duty in the current time window → auto-logs attendance if within window. Shows ACCESS GRANTED / ACCESS DENIED.
- **Attendance**: Viewable per-event in the event detail page. Exportable as CSV.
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
- No membership tiers/types — all members are equal
- App name: "Deployment Tracker"

## Gotchas

- Run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change before touching frontend code.
- After codegen, patch `lib/api-zod/src/generated/api.ts` to replace `zod.instanceof(File)` with `zod.any()` (esbuild/Node compat), and `lib/api-zod/src/generated/types/importMembersBody.ts` to replace `Blob` with `unknown`. Also ensure `lib/api-zod/src/index.ts` only exports from `./generated/api` (not `./generated/types` separately — that causes duplicate export errors).
- Staff seed only runs once (when the staff table is empty). To re-seed, clear the staff table first.
- `pnpm --filter @workspace/db run push-force` is needed if a schema change drops a column.
- The API server uses `zod` directly in new route files — ensure `zod: "catalog:"` stays in `artifacts/api-server/package.json` dependencies.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
