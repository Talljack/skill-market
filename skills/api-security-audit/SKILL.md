---

name: "API Security Audit"
description: "Audit REST APIs and webhooks for authentication bypass, signature verification, rate limiting, and idempotency bugs."
category: "security"
version: "1.0.0"
author: "talljack81"
license: "MIT"
tags: ["security", "api", "webhook", "audit"]
compatibility: ["Claude Code", "Codex", "Antigravity"]
---

# API Security Audit

## When to Use

- Activate when implementing or reviewing HTTP Route Handlers, webhooks, or admin endpoints.

## Checklist

1. **Fail-Closed Auth**: Missing tokens or unconfigured secrets must return `401` in production, never silently pass.
2. **Constant-Time Secret Comparison**: Compare bearer tokens and HMAC signatures with `crypto.timingSafeEqual`.
3. **Raw Body Signature Verification**: Verify webhook HMAC signatures against the raw request text before JSON parsing.
4. **Rate Limiting & Payload Bounds**: Enforce per-IP sliding window limits and strict Zod payload length limits.
