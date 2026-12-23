---

title: "Designing Atomic Credit Ledgers in Supabase Postgres"
description: "Why read-then-write credit checks fail under concurrency, and how to enforce zero-overdraft AI metering with a single SQL RPC and RLS."
date: "2026-12-22"
author: "Engineering Team"
tags: "Supabase, Postgres, AI SaaS, Architecture"
---

## Why Naive Credit Checks Break in Production

Most AI SaaS tutorials check a user's balance in JavaScript, call OpenAI, and then subtract credits in a second database query. Under concurrent requests—or when a user opens two tabs—that pattern allows negative balances and silent revenue leaks.

## The Single-Transaction Postgres RPC Pattern

Instead of checking balances in Node.js, lock the user's profile row with `SELECT ... FOR UPDATE`, verify today's daily quota and credit balance inside PostgreSQL, and write an append-only row into `credit_ledger` in the same transaction:

```sql
update public.profiles
set credit_balance = credit_balance - p_cost,
    updated_at = now()
where id = p_user_id
  and credit_balance >= p_cost
returning credit_balance into v_balance;
```

## Locking Down Privileges

Two PostgreSQL rules matter in every Supabase SaaS:

- **Revoke column updates**: Row-Level Security is row-level, not column-level. Always `REVOKE UPDATE ON public.profiles FROM authenticated` and `GRANT UPDATE (full_name, avatar_url, locale)` explicitly.
- **Revoke RPC execution**: `SECURITY DEFINER` functions in `public` are callable by `PUBLIC` by default. Always `REVOKE ALL` from `public, anon, authenticated` and grant execute strictly to `service_role`.
