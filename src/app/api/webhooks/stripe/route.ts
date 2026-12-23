import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { fulfillPaidOrder, fulfillRenewalInvoice, getStripeClient } from "@/lib/billing/stripe";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secret is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid webhook signature.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      // Only fulfill once funds have actually settled
      if (event.type === "checkout.session.completed" && session.payment_status !== "paid") {
        break;
      }

      await fulfillPaidOrder({
        orderId: session.metadata?.orderId || undefined,
        userId: session.metadata?.userId || undefined,
        skuId: session.metadata?.sku || undefined,
        stripeSessionId: session.id,
        stripeCustomerId:
          typeof session.customer === "string" ? session.customer : (session.customer?.id ?? null),
        stripeSubscriptionId:
          typeof session.subscription === "string"
            ? session.subscription
            : (session.subscription?.id ?? null),
        stripePaymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : (session.payment_intent?.id ?? null),
      });
      break;
    }

    case "invoice.payment_succeeded": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId =
        typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
      if (admin && customerId) {
        await admin
          .from("profiles")
          .update({
            subscription_status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId);

        // Grant recurring renewal credits strictly on renewal cycles (skip initial checkout)
        if (invoice.billing_reason === "subscription_cycle" && invoice.id) {
          const line = invoice.lines?.data?.[0];
          const recurringInterval =
            line?.pricing?.price_details?.price &&
            typeof line.period?.end === "number" &&
            typeof line.period?.start === "number" &&
            line.period.end - line.period.start > 60 * 60 * 24 * 60
              ? "year"
              : "month";

          await fulfillRenewalInvoice({
            invoiceId: invoice.id,
            stripeCustomerId: customerId,
            interval: recurringInterval,
          });
        }
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId =
        typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
      if (admin && customerId) {
        await admin
          .from("profiles")
          .update({
            subscription_status: "past_due",
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId);
      }
      break;
    }

    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;
      if (admin && customerId) {
        const isActive = subscription.status === "active" || subscription.status === "trialing";
        await admin
          .from("profiles")
          .update({
            plan: isActive ? "pro" : "free",
            subscription_status: subscription.status,
            stripe_subscription_id: subscription.id,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_customer_id", customerId)
          .neq("plan", "lifetime");
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId =
        typeof subscription.customer === "string"
          ? subscription.customer
          : subscription.customer?.id;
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

  return NextResponse.json({ received: true, type: event.type });
}
