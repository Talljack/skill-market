---

name: saas-clone-and-launch
description: Step-by-step fast customization playbook for turning this AI SaaS starter template into a brand-new, niche-specific production AI SaaS in minutes. Use whenever the user says "customize this template for X", "turn this into my SaaS", "rebrand this starter", or starts a new product from this repository.
---

# Clone & Launch Customization Skill (10-Minute Playbook)

When a user asks you to adapt this template into a specific AI SaaS product (e.g., "AI Podcast Clipper", "AI Resume Reviewer", "AI SQL Copilot"), execute these **6 deterministic steps in order**:

## Step 1 — Scaffold or Rebrand Identity (1 Command)

- **Creating a new sibling project** (recommended): run the built-in `create-shipzero` CLI:

  ```bash
  pnpm scaffold -- ../<product-slug> \
    --name "<ProductName>" \
    --domain "https://<domain>" \
    --email "support@<domain>" \
    --billing stripe \
    --disable <unusedFeatures> \
    --yes
  ```

- **Rebranding in-place** (if already inside the cloned repo): run `pnpm bootstrap` (all `localStorage` and cookie keys automatically inherit `siteConfig.brand.slug`):

  ```bash
  pnpm bootstrap -- \
    --name "<ProductName>" \
    --slug "<product-slug>" \
    --domain "https://<domain>" \
    --email "support@<domain>"
  ```

## Step 2 — Configure `src/config/site.ts` (Single Source of Truth)

Edit **only** `src/config/site.ts` to shape the product:

1. **`brand.icon`**: Keep `"letter"` monogram or switch to `"image"` (`/images/logo.png`).
2. **`features`**: Turn **off** every module that does not serve the user's core product loop (e.g., `agentSearch`, `floatingAgentChat`, `storageUploads`, `apiKeys`, `blog`, `roiCalculator`). Never leave unused demo modules enabled.
3. **`billing`**: Choose `provider: "stripe"` or `"creem"`, and tune `skus` (`priceCents`, `creditsGranted`, `planGranted`).
4. **`presets`**: Replace the 3 starter AI presets with the user's real product workflows (`id`, `creditCost`, `maxTokens`, `temperature`, `systemPrompt`, bilingual `name`/`description`/`placeholder`/`samplePrompt`).
5. **`monitoring`**: Keep `enableFunnelEvents: false` unless the user explicitly asks for custom funnel tracking.

## Step 3 — Update Bilingual Copy & Demo Fallback

1. Update Hero headline, value props, pricing plan descriptions, testimonials, and FAQ in **both** `src/lib/i18n/en.ts` and `src/lib/i18n/zh.ts` (must keep 100% key and array-length parity; verified by `pnpm test`).
2. Update `buildDemoResponse()` in `src/lib/ai/provider.ts` so the zero-key Demo Mode outputs realistic sample results for the new presets.
3. Replace `public/images/hero-prism.jpg` (optional) and starter blog posts under `content/blog/*.md` (or set `features.blog = false`).

## Step 4 — Extend Database Only If Needed

- If the new SaaS needs domain tables beyond `profiles`, `orders`, `credit_ledger`, `ai_generations`, `api_keys`, and `newsletter_subscribers`:
  1. Add a new timestamped SQL file in `supabase/migrations/` with RLS enabled.
  2. Mirror the exact DDL in `supabase/schema.sql` (verified 1:1 by `pnpm verify`).
  3. Update `src/types/database.ts`.

## Step 5 — Check Environment Readiness

Run:

```bash
pnpm env:check
```
Confirm which integrations are `LIVE` vs `DEMO` before connecting Supabase / Stripe / Creem / LLM keys in `.env.local`.

## Step 6 — Strict Verification Before Delivery

1. Stop any running `pnpm dev` process first (prevents `.next` cache corruption).
2. Run the full 5-gate verification suite (must pass with **0 errors and 0 warnings**):

   ```bash
   pnpm verify
   ```
3. Start `pnpm dev` and run the live route/API smoke test:

   ```bash
   pnpm test:smoke
   ```
4. Commit using Conventional Commits (`feat: ...`, `chore: ...`).
