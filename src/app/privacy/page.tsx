import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        Effective for {siteConfig.brand.name} ({siteConfig.brand.domain})
      </p>

      <div className="mt-8 space-y-6 text-base leading-relaxed text-[var(--text-secondary)]">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Data we collect</h2>
          <p>
            When you create an account on {siteConfig.brand.name}, we store your email address,
            basic profile metadata provided by your sign-in provider, your credit ledger, and the
            prompts/outputs you choose to generate.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Payments and AI processing
          </h2>
          <p>
            Payments are processed securely by Stripe. We never store raw credit card numbers on our
            servers. AI prompts are transmitted strictly to the configured model provider to fulfill
            your request.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Export and account deletion
          </h2>
          <p>
            You can export a complete JSON copy of your data or permanently delete your account at
            any time from the Dashboard. Account deletion automatically cancels any active Stripe
            subscriptions before removing your records.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">4. Contact</h2>
          <p>
            Questions about privacy? Email{" "}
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
