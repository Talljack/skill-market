import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site";
import { hashClientIp } from "@/lib/ai/guardrails";
import { sendTransactionalEmail } from "@/lib/email/send";
import { renderWelcomeEmail } from "@/lib/email/templates";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getAppUrl } from "@/lib/utils";

const subscribeSchema = z.object({
  email: z.string().email().max(160),
  locale: z.enum(["en", "zh"]).default("en"),
  source: z.string().max(40).default("homepage"),
});

export async function POST(request: Request) {
  if (!siteConfig.features.newsletter) {
    return NextResponse.json({ error: "Newsletter disabled." }, { status: 404 });
  }

  const ip = (request.headers.get("x-forwarded-for") || "127.0.0.1").split(",")[0].trim();
  const limit = checkRateLimit(`newsletter:${hashClientIp(ip)}`, 5, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  const { email, locale, source } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  const admin = createAdminSupabaseClient();
  let isNewSubscriber = true;
  if (admin) {
    const { data: existing } = await admin
      .from("newsletter_subscribers")
      .select("id")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (existing) {
      isNewSubscriber = false;
    } else {
      await admin.from("newsletter_subscribers").insert({
        email: normalizedEmail,
        locale,
        source,
      });
    }
  }

  // Only send HTML welcome email on brand-new inserts (prevents email-bombing duplicates)
  if (isNewSubscriber) {
    const tpl = renderWelcomeEmail({ locale, appUrl: getAppUrl() });
    await sendTransactionalEmail({
      to: normalizedEmail,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
  }

  return NextResponse.json({ subscribed: true, email: normalizedEmail });
}
