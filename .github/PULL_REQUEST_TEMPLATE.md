## Summary

<!-- Briefly describe what changed and why. -->

## Type of Change

- [ ] Feature (`feat`)
- [ ] Bug fix (`fix`)
- [ ] Refactor / Perf (`refactor` / `perf`)
- [ ] Tooling / CI / Docs (`chore` / `ci` / `docs`)

## Verification Checklist

- [ ] `pnpm verify` passes locally (static audit + Biome + TypeScript + unit tests + Next.js 16 build)
- [ ] Both **Dark** and **Light** modes verified with WCAG AA contrast
- [ ] Mobile viewport (`390px`) verified with zero horizontal overflow
- [ ] Bilingual i18n parity (`en.ts` & `zh.ts`) maintained
- [ ] No database RLS / billing / credit-ledger security regressions
- [ ] If SQL changed: `supabase/migrations/*` and `supabase/schema.sql` stay 1:1 synced
