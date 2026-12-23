import { siteConfig } from "../../config/site.ts";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapEmailLayout(params: {
  preview: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}): string {
  const brand = escapeHtml(siteConfig.brand.name);
  const letter = escapeHtml(siteConfig.brand.icon.letter || siteConfig.brand.name.slice(0, 1));
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:28px 0 8px;">
           <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#09090b;color:#fafafa;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:10px;">
             ${escapeHtml(params.ctaLabel)}
           </a>
         </div>`
      : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(params.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#09090b;">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(params.preview)}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <div style="display:inline-flex;align-items:center;gap:10px;margin-bottom:24px;">
                  <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;background:#09090b;color:#fafafa;border-radius:7px;font-weight:800;font-size:14px;">${letter}</span>
                  <span style="font-weight:800;font-size:16px;letter-spacing:-0.02em;color:#09090b;margin-left:8px;">${brand}</span>
                </div>
                <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;letter-spacing:-0.02em;color:#09090b;">${escapeHtml(params.heading)}</h1>
                <div style="font-size:15px;line-height:1.65;color:#3f3f46;">
                  ${params.bodyHtml}
                </div>
                ${ctaBlock}
                <hr style="border:none;border-top:1px solid #e4e4e7;margin:28px 0 16px;" />
                <p style="margin:0;font-size:12px;line-height:1.6;color:#71717a;">
                  ${escapeHtml(
                    params.footerNote ||
                      `${siteConfig.brand.name} · ${siteConfig.brand.domain} · Support: ${siteConfig.brand.supportEmail}`,
                  )}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderWelcomeEmail(params: { locale?: "en" | "zh"; appUrl: string }): {
  subject: string;
  html: string;
  text: string;
} {
  const isZh = params.locale === "zh";
  const subject = isZh
    ? `欢迎加入 ${siteConfig.brand.name}`
    : `Welcome to ${siteConfig.brand.name}`;

  const html = wrapEmailLayout({
    preview: isZh
      ? `你的 ${siteConfig.brand.name} 账号与免费积分已就绪`
      : `Your ${siteConfig.brand.name} workspace is ready`,
    heading: subject,
    bodyHtml: isZh
      ? `<p style="margin:0 0 12px;">感谢关注 <strong>${escapeHtml(siteConfig.brand.name)}</strong>。我们会分享真正可落地的 AI SaaS 工程架构、支付稳定性与成本控制经验。</p>
         <p style="margin:0;">现在即可打开工作台体验多模型流式生成与 Agent 联网搜索。</p>`
      : `<p style="margin:0 0 12px;">Thanks for joining <strong>${escapeHtml(siteConfig.brand.name)}</strong>. We share practical engineering notes on AI workflows, billing reliability, and margin control.</p>
         <p style="margin:0;">Open your studio anytime to test multi-provider streaming and cited Agent Search.</p>`,
    ctaLabel: isZh ? "打开 AI 工作台" : "Open AI Studio",
    ctaUrl: `${params.appUrl}/app`,
  });

  const text = isZh
    ? `欢迎加入 ${siteConfig.brand.name}。打开工作台：${params.appUrl}/app`
    : `Welcome to ${siteConfig.brand.name}. Open AI Studio: ${params.appUrl}/app`;

  return { subject, html, text };
}

export function renderPaymentReceiptEmail(params: {
  sku: string;
  amountFormatted: string;
  creditsGranted: number;
  appUrl: string;
  locale?: "en" | "zh";
}): { subject: string; html: string; text: string } {
  const isZh = params.locale === "zh";
  const subject = isZh
    ? `${siteConfig.brand.name} 支付成功收据 (${params.amountFormatted})`
    : `Your ${siteConfig.brand.name} receipt (${params.amountFormatted})`;

  const html = wrapEmailLayout({
    preview: isZh
      ? `已到账 ${params.creditsGranted.toLocaleString()} 积分`
      : `${params.creditsGranted.toLocaleString()} credits added to your account`,
    heading: isZh ? "支付成功，积分已自动入账" : "Payment confirmed — credits added",
    bodyHtml: `<p style="margin:0 0 16px;">${
      isZh
        ? "感谢支持！你的本次支付已完成履约，明细如下："
        : "Thank you for upgrading. Your payment has been fulfilled with the details below:"
    }</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e4e4e7;border-radius:10px;padding:14px 16px;background:#fafafa;font-size:14px;">
        <tr><td style="padding:4px 0;color:#71717a;">Plan / SKU</td><td align="right" style="padding:4px 0;font-weight:600;color:#09090b;">${escapeHtml(params.sku)}</td></tr>
        <tr><td style="padding:4px 0;color:#71717a;">Amount</td><td align="right" style="padding:4px 0;font-weight:600;color:#09090b;">${escapeHtml(params.amountFormatted)}</td></tr>
        <tr><td style="padding:4px 0;color:#71717a;">Credits Granted</td><td align="right" style="padding:4px 0;font-weight:700;color:#059669;">+${params.creditsGranted.toLocaleString()}</td></tr>
      </table>`,
    ctaLabel: isZh ? "查看控制台与账单" : "View Dashboard & Ledger",
    ctaUrl: `${params.appUrl}/dashboard`,
  });

  const text = `${subject}\nSKU: ${params.sku}\nAmount: ${params.amountFormatted}\nCredits: +${params.creditsGranted}\nDashboard: ${params.appUrl}/dashboard`;

  return { subject, html, text };
}

export function renderLowCreditsEmail(params: {
  remainingCredits: number;
  appUrl: string;
  locale?: "en" | "zh";
}): { subject: string; html: string; text: string } {
  const isZh = params.locale === "zh";
  const subject = isZh
    ? `${siteConfig.brand.name} 积分余额提醒（剩余 ${params.remainingCredits}）`
    : `Low credit balance on ${siteConfig.brand.name} (${params.remainingCredits} left)`;

  const html = wrapEmailLayout({
    preview: subject,
    heading: isZh ? "你的积分即将用尽" : "You're running low on credits",
    bodyHtml: isZh
      ? `<p style="margin:0;">当前账户仅剩 <strong>${params.remainingCredits}</strong> 积分。可随时升级 Pro 方案或购买永不过期的 $5 / 500 积分加油包，避免工作流中断。</p>`
      : `<p style="margin:0;">Your account has <strong>${params.remainingCredits}</strong> credits remaining. Upgrade to Pro or grab a one-time $5 / 500-credit top-up pack anytime to keep shipping without interruption.</p>`,
    ctaLabel: isZh ? "补充积分 / 升级方案" : "Top Up Credits",
    ctaUrl: `${params.appUrl}/pricing`,
  });

  const text = `${subject}\nTop up: ${params.appUrl}/pricing`;

  return { subject, html, text };
}
