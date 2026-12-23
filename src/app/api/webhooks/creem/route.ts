import { NextResponse } from "next/server";
import { verifyCreemSignature } from "@/lib/billing/creem";
import { fulfillPaidOrder, fulfillRenewalInvoice } from "@/lib/billing/stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

interface CreemWebhookPayload {
  eventType?: string;
  object?: {
    id?: string;
    request_id?: string;
    status?: string;
    customer?: { id?: string; email?: string } | string;
    subscription?: { id?: string; billing_period?: string } | string;
    metadata?: {
      orderId?: string;
      userId?: string;
      sku?: string;
    };
  };
}

export async function POST(request: Request) {
  const secret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "CREEM_WEBHOOK_SECRET is not configured." }, { status: 503 });
  }

  const signature = request.headers.get("creem-signature") || "";
  const rawBody = await request.text();

  if (!verifyCreemSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid creem-signature header." }, { status: 400 });
  }

  let payload: CreemWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as CreemWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventType = payload.eventType || "";
  const obj = payload.object ?? {};
  const customerId = typeof obj.customer === "string" ? obj.customer : (obj.customer?.id ?? null);
  const subscriptionId =
    typeof obj.subscription === "string" ? obj.subscription : (obj.subscription?.id ?? null);

  const admin = createAdminSupabaseClient();

  switch (eventType) {
    case "checkout.completed": {
      await fulfillPaidOrder({
        orderId: obj.metadata?.orderId || obj.request_id || undefined,
        userId: obj.metadata?.userId || undefined,
        skuId: obj.metadata?.sku || undefined,
        stripeSessionId: obj.id || `creem-${Date.now()}`,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
      });
      break;
    }

    case "subscription.paid": {
      if (customerId && obj.id) {
        const period =
          typeof obj.subscription === "object" ? obj.subscription?.billing_period : undefined;
        await fulfillRenewalInvoice({
          invoiceId: `creem_sub_${obj.id}`,
          stripeCustomerId: customerId,
          interval: period === "every-year" ? "year" : "month",
        });
      }
      break;
    }

    case "subscription.canceled":
    case "subscription.expired": {
      if (admin && customerId) {
        // Strict Lifetime protection: never downgrade lifetime buyers
        await admin
          .from("profiles")
          .update({
            plan: "free",
            subscription_status: "canceled",
            stripe_subscription_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId)
          .neq("plan", "lifetime");
      }
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true, eventType });
}
