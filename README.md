# CBCPoint App (frontend)

Vue 3 + Vite + Pinia + Tailwind CSS 4 + Zod + nanoid frontend, powered by the
`cbcpoint-backend` API. The browser never talks to the secret vault directly:
schools submit gateway keys through the backend, which stores ciphertext in
`secret-store` and only ever returns metadata.

## Run

```sh
npm install
cp .env.example .env   # VITE_API_BASE_URL (core), VITE_INFRA_API_BASE_URL (domains), or /v1 + /api dev proxies
npm run dev            # frontend on :5173 (proxies /v1 → :8787 core, /api → :3001 infra)
npm run type-check     # vue-tsc
npm run build          # production build
```

Full platform (four terminals, same `JWT_SECRET`, same Firestore project):

Production API: `https://cbcpoint.tubnixventures.workers.dev` (the app's
`VITE_API_BASE_URL`; replace this build-time URL when the custom domain is ready).

| # | Service | Command | Port |
| --- | --- | --- | --- |
| 1 | Core backend `cbcpoint` | `npx wrangler dev` (or `npm run dev`) | :8787 |
| 2 | Infra/messaging `cbcpoint-domains` | `npm run dev` | :3001 |
| 3 | Admin worker `cbcpoint-admin` | `npx wrangler dev --port 8788` | :8788 |
| 4 | This app | `npm run dev` | :5173 |

## Demo logins

Run the backend in development mode with sandbox bootstrap enabled, open the
login page, press **Seed demo data**, tap an account, and sign in. Password for
both: `Demo1234!`.

| Account | Portal | School |
| --- | --- | --- |
| `amina.wanjiku@cbcpoint.co.ke` | School staff (owner) | Mombasa Ridge Senior School |
| `david.kamau@cbcpoint.co.ke` | Parent (one linked child) | Rift Valley Academy |

## Architecture

- `src/api/` — typed fetch client (`X-Request-Id` via nanoid, bearer auth,
  `Idempotency-Key` on mutations, Zod envelope checks) plus one module per
  backend domain (`auth`, `institutions`, `secrets`, `academics`, `finance`,
  `operations`, `people`, `campus`). Shared Zod form schemas live in `schemas.ts`.
- `src/stores/` — Pinia setup stores: `auth` (tokens, context, memberships,
  portal switching, `can()` permission checks with wildcard support),
  `institution` (school, branches, gateway readiness), `ui` (sidebar, toasts).
- `src/composables/` — `useResource` (loading/error/reload for any fetch) and
  `useForm` (Zod-validated forms with per-field errors).
- `src/components/ui/` — 15 tiny primitives (button, input, select, textarea,
  card, table, badge, alert, empty, modal, skeleton, avatar, tabs, toasts,
  field). Every component stays under 150 lines.
- `src/components/layout/` — `AppShell` (sidebar + topbar), `AuthLayout`.
- `src/components/domain/` — `PageHeader`, `StatCard`, `MemberSwitcher`,
  `SecretKeyForm`, `PaymentReadinessCards`, `AvatarUploader`.
- `src/views/` — one thin view per product area (43 total). Views only compose
  components + composables and stay under 200 lines each.

## Platform billing

- Who pays: institutions (base + per-teacher seats) and learners (monthly).
  Parents pay nothing; teachers/staff never sign up (created by the school).
- Tiers: every price varies by the school's level — ECDE/pre-primary,
  primary, junior secondary, secondary, TVET, college, university, special
  college. Bill = base(level) + teachers × seat(level) + custom-domain email
  usage. Teacher seats count teaching staff only (teacher, principal,
  deputy principal).
- Learner gate: login returns 402 plus a short-lived billing token until the
  current month is renewed and all arrears are cleared (payments apply
  oldest-first). The `/subscription` page works with the billing token alone,
  so blocked learners can self-pay; parents pay via a linked child, finance
  staff can record payments too.
- Prices and school tiers are managed in the `cbcpoint-admin` pricing table;
  the app and core backend only read them.

## Conventions

- All pages are responsive: drawer sidebar on mobile, scrollable tables,
  bottom-sheet modals, `sm:`/`lg:` grids throughout.
- Permission-gated nav: sidebar items declare a backend permission and hide
  when `auth.can()` fails; routes stay guarded by the auth bootstrap.
- Never render vault secret values: `SecretKeysView` shows metadata only.
- Avatars upload straight to R2 via presigned URLs, then confirm on the user
  record (`AvatarUploader` + `/v1/identity/me/avatar/*`).
