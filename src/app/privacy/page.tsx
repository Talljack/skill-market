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
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            1. No accounts or tracking by default
          </h2>
          <p>
            {siteConfig.brand.name} does not require user registration, login, or payment details to
            browse, search, or install Agent Skills. Only your UI preferences (language and
            light/dark theme) are stored locally in your browser.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Community Skill submissions
          </h2>
          <p>
            When you submit a Skill on the Publish page, the metadata and Markdown content you enter
            (including your author handle and optional source URL) are submitted as a public Pull
            Request to{" "}
            <a
              href={siteConfig.brand.githubRepo}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--accent)] hover:underline"
            >
              {siteConfig.skillMarket.githubRepo}
            </a>
            . Never include API keys, private credentials, or personal data in submitted skills.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Abuse prevention & rate limiting
          </h2>
          <p>
            We process transient request IP addresses strictly in memory for rate limiting on the
            import and submission endpoints. No personal profiles or behavioral analytics are sold
            or shared with third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">4. Contact</h2>
          <p>
            Questions or removal requests? Email{" "}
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
