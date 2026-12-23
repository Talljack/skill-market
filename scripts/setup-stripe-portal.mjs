#!/usr/bin/env node
/**
 * Verifies that an active default Stripe Billing Portal configuration exists.
 * If none is found, creates a production-ready default configuration automatically.
 *
 * Usage:
 *   STRIPE_SECRET_KEY=sk_live_... NEXT_PUBLIC_APP_URL=https://yourdomain.com node scripts/setup-stripe-portal.mjs
 */

import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");

if (!secretKey) {
  console.error("Missing STRIPE_SECRET_KEY environment variable.");
  process.exit(1);
}

const stripe = new Stripe(secretKey, { typescript: true });

const existing = await stripe.billingPortal.configurations.list({
  active: true,
  is_default: true,
  limit: 1,
});

if (existing.data.length > 0) {
  console.log(`Active default Stripe Billing Portal already exists: ${existing.data[0].id}`);
  process.exit(0);
}

const created = await stripe.billingPortal.configurations.create({
  default_return_url: `${appUrl}/dashboard`,
  business_profile: {
    privacy_policy_url: `${appUrl}/privacy`,
    terms_of_service_url: `${appUrl}/terms`,
  },
  features: {
    invoice_history: { enabled: true },
    payment_method_update: { enabled: true },
    subscription_cancel: {
      enabled: true,
      mode: "at_period_end",
    },
  },
});

console.log(`Created active default Stripe Billing Portal configuration: ${created.id}`);
