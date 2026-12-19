# Neivio Forms Next — prototype

A working front-end prototype of the redesigned Neivio Forms for Singapore
condo MCSTs. Direction: **template-first** (start from a proven form, not a
blank page) and **register-first-class** (numbered inventory — bicycle lots,
carpark lots — is visible and managed, not hidden field config).

> **Demo data warning:** everything here is invented demo data (demo units
> like #08-02, demo lots, demo residents), labelled with a DEMO DATA banner.
> There is no login and no backend. State lives in React context +
> `localStorage` in your browser only. "Reset demo data" in the header
> restores the seed.

## Stack

- TanStack Start (file routing, SSR) + React 19 + TypeScript strict
- shadcn components (`src/components/ui/`, 14 components) + Tailwind CSS 4
- Impeccable applied (`PRODUCT.md`; `impeccable detect --json src` → `[]`)
- Neivio palette: navy `#0F2D5C`, blue `#1A4F8A`, gold `#C8922A`

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build to dist/
npx tsc --noEmit   # typecheck
```

## What works

- **Dashboard `/`** — counts (new, acknowledged, active forms, free items),
  quick links, recent submissions, guided demo loop.
- **Forms `/forms`** — template gallery (Bicycle lot application, Renovation
  request, Move-in/out booking, Feedback); "Use template" clones into the
  builder. Your forms list with on/off switch, fill, edit, delete.
- **Builder `/forms/$id/edit`** — grouped palette (Basic: text, textarea,
  number, date, select, checkbox; Smart: requester, unit, register pick,
  register held), collapsible field list with up/down/duplicate/delete,
  properties panel (label, help, required, options, register link +
  on-approve assign/free/none), live resident preview that updates as you
  type. Save persists to localStorage.
- **Registers `/registers`** — Bicycle lots and Carpark lots demo registers;
  define/edit a register (name, item noun, per-item fields), records table
  with add/edit/delete, status free/assigned/lost/retired, assigned unit.
- **Fill `/fill/$id`** — resident view with demo unit selector; register pick
  shows only free lots; register held shows what the unit holds; required
  validation; submit creates a submission (ref F-1004…).
- **Approvals `/approvals`** — queue with explicit steps only:
  New → Acknowledged → Approved/Rejected → Done (no free-form toggle, enforced
  in the store too). Detail panel shows answers, what approving will do to
  registers, and a note to the resident. Approving assigns the picked lot to
  the unit (or frees returned items); approving a lot someone else took
  errors with an explanation instead of silently failing.
- **Office records `/records`** — search + unit/status filters over
  submissions, plus "what units hold" across registers.

Try the loop: Forms → Fill the bicycle form (unit #08-02, pick a free lot) →
Approvals → Acknowledge → Approve → Registers shows the lot assigned to
#08-02, and Records shows it under that unit.

## Design decisions

- One shared field renderer (`src/lib/ui.tsx`) powers both the builder
  preview and the resident fill page, so the preview cannot drift from what
  residents get.
- Submissions snapshot the form's fields at submit time, so editing a form
  never rewrites history.
- State and all business rules (allowed transitions, register effects on
  approval) live in `src/lib/store.tsx`; routes are presentation only.
- Calm, plain-language office UI; gold is reserved for the demo banner and
  "new" attention states.

## Limits (honest)

- **No auth, no backend, no multi-user, no email/push.** Anyone with the page
  can do everything; data never leaves the browser.
- **Deployment unproven:** `npm run build` produces `dist/client` +
  `dist/server`, but no hosting adapter has been selected or tested live.
- No file/signature fields, conditional logic, payments, caps per unit, or
  reservation/hold on a picked lot (first approval wins, with a clear error
  for the loser — same as current Neivio, now surfaced before it bites).
- Demo units/requester are pickers, not real accounts or unit links.

## Deploy to Cloudflare Workers

Configured with `@cloudflare/vite-plugin` + `cloudflare.config.ts`
(worker name `neivio-forms-next`; `wrangler.jsonc` kept for Wrangler tooling).

```bash
npx cf login     # or: npx wrangler login — once, on your own machine
npm run deploy   # build + cf deploy --prebuilt → *.workers.dev URL
```

Demo warning still applies: no login/backend, state is per-browser
`localStorage`. Anyone with the URL sees the demo. Use Cloudflare Access
if it must stay private.

Auto-deploy: Workers Builds connected 19 Dec 2026 — pushes to main deploy automatically.
