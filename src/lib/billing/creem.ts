import crypto from "node:crypto";
import type { SkuDefinition } from "../../config/site.ts";

export interface CreemCheckoutResult {
  checkoutUrl: string;
  checkoutId: string;
}

export function isCreemConfigured(): boolean {
  return Boolean(process.env.CREEM_API_KEY?.trim());
}

export function getCreemApiBase(): string {
  const key = process.env.CREEM_API_KEY?.trim() || "";
  return key.startsWith("creem_test_") ? "https://test-api.creem.io/v1" : "https://api.creem.io/v1";
}

export function getCreemProductId(skuId: SkuDefinition["id"]): string | null {
  const map: Record<SkuDefinition["id"], string> = {
    monthly: "CREEM_PRODUCT_MONTHLY",
    yearly: "CREEM_PRODUCT_YEARLY",
    lifetime: "CREEM_PRODUCT_LIFETIME",
    credits_500: "CREEM_PRODUCT_CREDITS_500",
  };
  return process.env[map[skuId]]?.trim() || null;
}

/**
 * Verifies Creem webhook HMAC-SHA256 signature using constant-time comparison.
 */
export function verifyCreemSignature(rawBody: string, signature: string, secret: string): boolean {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const sigBuf = Buffer.from(signature.trim().toLowerCase(), "utf8");
  const expBuf = Buffer.from(expected.toLowerCase(), "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function createCreemCheckoutSession(params: {
  sku: SkuDefinition;
  orderId?: string;
  userId: string;
  email?: string;
  successUrl: string;
}): Promise<CreemCheckoutResult> {
  const apiKey = process.env.CREEM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("CREEM_API_KEY is not configured.");
  }

  const productId = getCreemProductId(params.sku.id);
  if (!productId) {
    throw new Error(`Missing Creem product ID env var for SKU "${params.sku.id}".`);
  }

  const res = await fetch(`${getCreemApiBase()}/checkouts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      product_id: productId,
      request_id: params.orderId || `req-${Date.now()}`,
      success_url: params.successUrl,
      customer: params.email ? { email: params.email } : undefined,
      metadata: {
        orderId: params.orderId ?? "",
        userId: params.userId,
        sku: params.sku.id,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Creem checkout error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    id?: string;
    checkout_url?: string;
  };

  if (!data.checkout_url || !data.id) {
    throw new Error("Invalid response from Creem checkout API.");
  }

  return {
    checkoutId: data.id,
    checkoutUrl: data.checkout_url,
  };
}
