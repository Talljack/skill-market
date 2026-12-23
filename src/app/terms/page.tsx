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
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Open-source usage</h2>
          <p>
            Skills listed on {siteConfig.brand.name} are provided for personal and commercial
            developer workflows under their stated open-source licenses (MIT unless noted
            otherwise). Always review shell commands and instructions before running a skill in your
            environment.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            2. Community submissions & review
          </h2>
          <p>
            By submitting a Skill via the Publish page, you confirm that you have the right to share
            the content under an open-source license and that it contains no malicious commands,
            secret exfiltration, or private credentials. Maintainers review and may edit or decline
            any Pull Request.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            3. Fair use & availability
          </h2>
          <p>
            Automated spam, SSRF probing, or attempts to bypass submission rate limits are
            prohibited. {siteConfig.brand.name} is provided &ldquo;as is&rdquo; without warranty of
            any kind.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">4. Contact</h2>
          <p>
            Support or takedown inquiries:{" "}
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
