#!/usr/bin/env node
/**
 * Live HTTP route & API contract smoke test (`pnpm test:smoke`).
 * Run against a running local or preview server:
 *   SMOKE_BASE_URL=http://localhost:3000 pnpm test:smoke
 */

import assert from "node:assert/strict";

const baseUrl = (process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

const pageChecks = [
  "/",
  "/skills",
  "/skills/code-review-checklist",
  "/publish",
  "/app",
  "/pricing",
  "/dashboard",
  "/blog",
  "/llms.txt",
  "/llms-full.txt",
  "/robots.txt",
  "/sitemap.xml",
];

async function run() {
  console.log(`\nRunning HTTP smoke tests against ${baseUrl}...\n`);

  for (const route of pageChecks) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, `GET ${route} expected 200, got ${res.status}`);
    console.log(`  PASS  GET ${route} (${res.status})`);
  }

  // Health endpoint
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200, `GET /api/health expected 200, got ${health.status}`);
  const healthJson = await health.json();
  assert.equal(healthJson.status, "ok");
  console.log(`  PASS  GET /api/health (status=${healthJson.status})`);

  // Skill Market registry API
  const skillsRes = await fetch(`${baseUrl}/api/skills`);
  assert.equal(skillsRes.status, 200, `GET /api/skills expected 200, got ${skillsRes.status}`);
  const skillsJson = await skillsRes.json();
  assert.ok(Array.isArray(skillsJson.skills) && skillsJson.skills.length >= 1);
  console.log(
    `  PASS  GET /api/skills (count=${skillsJson.skills.length}, source=${skillsJson.source})`,
  );

  const rawSkill = await fetch(`${baseUrl}/api/skills/code-review-checklist/raw`);
  assert.equal(
    rawSkill.status,
    200,
    `GET /api/skills/.../raw expected 200, got ${rawSkill.status}`,
  );
  const rawText = await rawSkill.text();
  assert.ok(rawText.includes("Code Review Checklist"));
  console.log("  PASS  GET /api/skills/code-review-checklist/raw (200)");

  // Unauthenticated checkout must fail closed (401)
  const checkout = await fetch(`${baseUrl}/api/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sku: "yearly" }),
  });
  assert.equal(
    checkout.status,
    401,
    `POST /api/checkout unauth expected 401, got ${checkout.status}`,
  );
  console.log(`  PASS  POST /api/checkout unauth rejected (${checkout.status})`);

  // Empty AI prompt must fail validation (400)
  const badPrompt = await fetch(`${baseUrl}/api/ai/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presetId: "saas-copy", prompt: "" }),
  });
  assert.equal(
    badPrompt.status,
    400,
    `POST /api/ai/generate empty prompt expected 400, got ${badPrompt.status}`,
  );
  console.log(`  PASS  POST /api/ai/generate invalid prompt rejected (${badPrompt.status})`);

  // Invalid Bearer API key must fail closed (401)
  const badKey = await fetch(`${baseUrl}/api/v1/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer ak_live_invalid_token",
    },
    body: JSON.stringify({ presetId: "saas-copy", prompt: "Test prompt" }),
  });
  assert.equal(
    badKey.status,
    401,
    `POST /api/v1/generate invalid key expected 401, got ${badKey.status}`,
  );
  console.log(`  PASS  POST /api/v1/generate invalid key rejected (${badKey.status})`);

  console.log("\nAll HTTP smoke checks passed.\n");
}

run().catch((err) => {
  console.error("\nSmoke test failed:", err.message);
  process.exit(1);
});
