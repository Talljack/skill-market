---

name: "SQL Migration Safety"
description: "Zero-downtime PostgreSQL migration checklist covering locking, indexes, RLS policies, and rollback safety."
category: "data"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["postgres", "sql", "migrations", "rls"]
compatibility: ["Claude Code", "Codex", "Antigravity"]
---

# SQL Migration Safety

## When to Use

- Activate when writing or reviewing PostgreSQL / Supabase schema migrations.

## Safety Rules

1. **Avoid Table-Locking Defaults**: On large tables, add nullable columns first, backfill in batches, then add `NOT NULL` constraints.
2. **Concurrent Indexing**: Use `CREATE INDEX CONCURRENTLY` for production tables to avoid blocking writes.
3. **Row-Level Security**: Enable RLS on every user-facing table and verify `SELECT/INSERT/UPDATE/DELETE` policies explicitly.
4. **Schema Sync**: Keep migration files and canonical `schema.sql` 1:1 synchronized.
