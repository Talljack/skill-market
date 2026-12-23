import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        Terms of Service
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Effective for {siteConfig.brand.name} ({siteConfig.brand.domain})
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--text-secondary)]">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Service usage</h2>
          <p>
            You may use {siteConfig.brand.name} for lawful personal and commercial projects. You are
            responsible for the inputs you submit and for complying with applicable laws and AI
            provider usage policies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Credits and subscriptions
          </h2>
          <p>
            Recurring subscriptions renew automatically until canceled through the Stripe Customer
            Billing Portal. One-time credit packs and Lifetime plans grant credits as listed at
            checkout. Failed AI generations automatically refund deducted credits.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Fair use and availability
          </h2>
          <p>
            Daily generation caps protect service stability for all users. Automated abuse,
            credential sharing, or attempts to bypass rate limits may result in suspension.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">4. Contact</h2>
          <p>
            Support inquiries:{" "}
            <a
              href={`mailto:${siteConfig.brand.supportEmail}`}
              className="text-[var(--accent)] hover:underline"
            >
              {siteConfig.brand.supportEmail}
            </a>
            .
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
