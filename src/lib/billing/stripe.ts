import Stripe from "stripe";
import { getSku, type SkuDefinition, siteConfig } from "@/config/site";
import { grantUserCredits } from "@/lib/credits/ledger";
import { sendTransactionalEmail } from "@/lib/email/send";
import { renderPaymentReceiptEmail } from "@/lib/email/templates";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatUsd, getAppUrl } from "@/lib/utils";

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(secretKey, {
      typescript: true,
    });
  }
  return stripeClient;
}

export function buildCheckoutLineItem(
  sku: SkuDefinition,
): Stripe.Checkout.SessionCreateParams.LineItem {
  const configuredPriceId = process.env[sku.envPriceKey]?.trim();
  if (configuredPriceId) {
    return { price: configuredPriceId, quantity: 1 };
  }

  const productName = `${siteConfig.brand.name} — ${sku.id.replace("_", " ").toUpperCase()}`;

  if (sku.mode === "subscription" && sku.interval) {
    return {
      quantity: 1,
      price_data: {
        currency: sku.currency,
        unit_amount: sku.priceCents,
        recurring: { interval: sku.interval },
        product_data: {
          name: productName,
          description: `Includes ${sku.creditsGranted.toLocaleString()} AI credits`,
        },
      },
    };
  }

  return {
    quantity: 1,
    price_data: {
      currency: sku.currency,
      unit_amount: sku.priceCents,
      product_data: {
        name: productName,
        description: `Includes ${sku.creditsGranted.toLocaleString()} AI credits`,
      },
    },
  };
}

/**
 * Atomically & idempotently fulfills a paid Stripe Checkout session.
 * Uses conditional UPDATE (`status <> 'paid'`) or ledger reference_id check to prevent double-fulfillment races.
 */
export async function fulfillPaidOrder(params: {
  orderId?: string;
  userId?: string;
  skuId?: string;
  stripeSessionId: string;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  stripePaymentIntentId?: string | null;
}): Promise<{ fulfilled: boolean; reason: string }> {
  const admin = createAdminSupabaseClient();
  if (!admin) {
    return { fulfilled: false, reason: "supabase_admin_not_configured" };
  }

  const sku = params.skuId ? getSku(params.skuId) : null;
  if (!sku || !params.userId) {
    return { fulfilled: false, reason: "missing_sku_or_user" };
  }

  if (params.orderId) {
    // Atomic conditional update: only one concurrent webhook delivery can transition pending -> paid
    const { data: updated } = await admin
      .from("orders")
      .update({
        status: "paid",
        stripe_session_id: params.stripeSessionId,
        stripe_payment_intent_id: params.stripePaymentIntentId ?? null,
        paid_at: new Date().toISOString(),
      })
      .eq("id", params.orderId)
      .neq("status", "paid")
      .select("id");

    if (!updated || updated.length === 0) {
      return { fulfilled: false, reason: "already_paid" };
    }
  } else {
    // Fallback idempotency when orderId is absent: check credit_ledger reference_id
    const { data: existingLedger } = await admin
      .from("credit_ledger")
      .select("id")
      .eq("reference_id", params.stripeSessionId)
      .limit(1);

    if (existingLedger && existingLedger.length > 0) {
      return { fulfilled: false, reason: "already_fulfilled_session" };
    }
  }

  const profileUpdates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (params.stripeCustomerId) {
    profileUpdates.stripe_customer_id = params.stripeCustomerId;
  }
  if (params.stripeSubscriptionId) {
    profileUpdates.stripe_subscription_id = params.stripeSubscriptionId;
    profileUpdates.subscription_status = "active";
  }

  // Upgrade plan without ever downgrading an existing Lifetime buyer
  if (sku.planGranted === "lifetime") {
    profileUpdates.plan = "lifetime";
    await admin.from("profiles").update(profileUpdates).eq("id", params.userId);
  } else if (sku.planGranted === "pro") {
    profileUpdates.plan = "pro";
    await admin
      .from("profiles")
      .update(profileUpdates)
      .eq("id", params.userId)
      .neq("plan", "lifetime");
  } else if (Object.keys(profileUpdates).length > 1) {
    await admin.from("profiles").update(profileUpdates).eq("id", params.userId);
  }

  if (sku.creditsGranted > 0) {
    await grantUserCredits(
      params.userId,
      sku.creditsGranted,
      `purchase_${sku.id}`,
      params.orderId || params.stripeSessionId,
    );
  }

  // Send transactional HTML payment receipt (non-blocking)
  const { data: buyer } = await admin
    .from("profiles")
    .select("email, locale")
    .eq("id", params.userId)
    .maybeSingle();

  if (buyer?.email) {
    const receipt = renderPaymentReceiptEmail({
      sku: sku.id,
      amountFormatted: formatUsd(sku.priceCents),
      creditsGranted: sku.creditsGranted,
      appUrl: getAppUrl(),
      locale: buyer.locale === "zh" ? "zh" : "en",
    });
    await sendTransactionalEmail({
      to: buyer.email,
      subject: receipt.subject,
      html: receipt.html,
      text: receipt.text,
    });
  }

  return { fulfilled: true, reason: "ok" };
}

/**
 * Idempotently refills recurring subscription credits on `invoice.payment_succeeded` (`subscription_cycle`).
 */
export async function fulfillRenewalInvoice(params: {
  invoiceId: string;
  stripeCustomerId: string;
  interval?: "month" | "year" | null;
}): Promise<{ granted: boolean; reason: string }> {
  const admin = createAdminSupabaseClient();
  if (!admin) return { granted: false, reason: "supabase_admin_not_configured" };

  const { data: existing } = await admin
    .from("credit_ledger")
    .select("id")
    .eq("reference_id", params.invoiceId)
    .limit(1);

  if (existing && existing.length > 0) {
    return { granted: false, reason: "already_granted" };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("stripe_customer_id", params.stripeCustomerId)
    .maybeSingle();

  if (!profile?.id) {
    return { granted: false, reason: "customer_not_found" };
  }

  const credits =
    params.interval === "year"
      ? siteConfig.skus.yearly.creditsGranted
      : siteConfig.skus.monthly.creditsGranted;

  await grantUserCredits(
    profile.id,
    credits,
    params.interval === "year" ? "renewal_yearly" : "renewal_monthly",
    params.invoiceId,
  );

  return { granted: true, reason: "ok" };
}

/**
 * Cancels all active, trialing, or past_due Stripe subscriptions before deleting a user account.
 */
export async function cancelAllCustomerSubscriptions(stripeCustomerId: string): Promise<number> {
  const stripe = getStripeClient();
  if (!stripe || !stripeCustomerId) return 0;

  let canceled = 0;
  const statuses: Array<"active" | "trialing" | "past_due"> = ["active", "trialing", "past_due"];

  for (const status of statuses) {
    const subs = await stripe.subscriptions.list({
      customer: stripeCustomerId,
      status,
      limit: 50,
    });
    for (const sub of subs.data) {
      await stripe.subscriptions.cancel(sub.id);
      canceled += 1;
    }
  }

  return canceled;
}
