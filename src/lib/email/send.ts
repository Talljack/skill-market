import { Resend } from "resend";
import { siteConfig } from "@/config/site";
import { getServerEnv } from "@/lib/env";
import { logEvent } from "@/lib/monitoring/logger";

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean }> {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY) {
    return { sent: false };
  }

  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const from = env.RESEND_FROM_EMAIL || siteConfig.brand.supportEmail;

    await resend.emails.send({
      from: `${siteConfig.brand.name} <${from}>`,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    logEvent("info", "transactional_email_sent", {
      to: params.to,
      subject: params.subject,
    });
    return { sent: true };
  } catch (err) {
    logEvent("warn", "transactional_email_failed", {
      to: params.to,
      error: err instanceof Error ? err.message : "unknown",
    });
    return { sent: false };
  }
}
