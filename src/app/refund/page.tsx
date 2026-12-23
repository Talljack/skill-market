import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Refund Policy",
};

export default function RefundPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        7-Day Money-Back Guarantee
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Effective for {siteConfig.brand.name} ({siteConfig.brand.domain})
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--text-secondary)]">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            1. Full refund window
          </h2>
          <p>
            If {siteConfig.brand.name} does not fit your workflow, email{" "}
            <a
              href={`mailto:${siteConfig.brand.supportEmail}`}
              className="text-[var(--accent)] hover:underline"
            >
              {siteConfig.brand.supportEmail}
            </a>{" "}
            within 7 days of your initial purchase for a full refund via Stripe.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Self-serve subscription cancellation
          </h2>
          <p>
            You can cancel any recurring monthly or annual subscription at any time from the Stripe
            Billing Portal in your Dashboard. Access remains active until the end of the current
            billing period.
          </p>
        </section>
      </div>

      <div className="mt-10">
        <Link href="/" className="text-sm font-medium text-[var(--accent)] hover:underline">
          Back to home
        </Link>
      </div>
    </article>
  );
}
