---

name: saas-architecture-design
description: Product scoping, single-file config architecture, Supabase RLS data modeling, AI cost/quota guardrails, and Stripe/Creem monetization design for this AI SaaS starter. Use before implementing any new product module, database table, pricing tier, or AI workflow.
---

# SaaS Product & Architecture Design Skill

## 1. Strict Product Focus (Zero Bloat)

Before designing any new route, tab, or table, verify it directly serves the core product loop (**Try → Sign Up → Convert → Retain**).

- Never add empty placeholder modules, fake marketplaces, or vanity admin widgets.
- Every optional subsystem must be toggleable via `siteConfig.features` in `src/config/site.ts`.

## 2. Single-Source-of-Truth Configuration (`src/config/site.ts`)

All product customization must flow from `src/config/site.ts`:

- `brand` & `icon`: Name, domain, support email, monogram or logo image.
- `auth.providers`: Toggle Google, GitHub, Email Magic Link, Email Password.
- `billing`: Switch `provider` between `"stripe"` and `"creem"`, define `skus` (single source of truth for UI pricing, `/api/checkout`, and webhook credit grants).
- `presets` & `quotas`: Define AI workflows, per-call credit cost, `maxTokens`, daily limits, and signup bonus.
- `monitoring`: Optional consent-gated GA4 / Plausible / Umami / Clarity + `enableFunnelEvents` (default `false`).

## 3. Database & Security Design (Supabase Postgres)

- **Schema Parity**: Every DDL change goes into `supabase/migrations/*.sql`, is mirrored 1:1 to `supabase/schema.sql`, and typed in `src/types/database.ts`.
- **RLS Red-Lines**:
  - Enable RLS on every user-owned table.
  - Lock `public.profiles` updates at column level (`revoke update on public.profiles from authenticated` + explicit safe columns + `BEFORE UPDATE` trigger blocking `plan`, `role`, `credit_balance`, `stripe_customer_id` tampering).
  - Credit mutations (`consume_credits`, `grant_credits`) must be `SECURITY DEFINER` RPCs revoked from `PUBLIC`/`anon`/`authenticated` and callable only by `service_role`.
  - Storage buckets must enforce owner folder isolation (`auth.uid()::text = (storage.foldername(name))[1]`).

## 4. Monetization & AI Margin Protection

- **Server-Side Metering**: Never trust client-supplied credit costs, plan names, or prices. Look up SKUs and presets on the server from `siteConfig`.
- **Atomic Debit + Guaranteed Refund**: Deduct credits _before_ calling the LLM; attach `onError` and empty-output checks to refund atomically on upstream failure.
- **Webhook Idempotency**:
  - Verify cryptographic signatures (`stripe.webhooks.constructEvent` / Creem HMAC-SHA256).
  - Verify `payment_status === "paid"` before granting credits.
  - Claim orders atomically with conditional status updates (`pending` → `paid`) to prevent double-fulfillment.
  - Guard Lifetime buyers with `.neq("plan", "lifetime")` on subscription cancellation/downgrade events.
  - Cancel active Stripe subscriptions before deleting a user account (`/api/account/delete`).
