"use client";

import type React from "react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { trackEvent } from "@/lib/monitoring/analytics";

export function NewsletterSection() {
  const { dict, locale } = useI18n();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setStatus("error");
      setMessage(dict.newsletter.invalidEmail);
      return;
    }

    setStatus("loading");
    setMessage(null);

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale, source: "homepage" }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setStatus("error");
        setMessage(data.error || dict.newsletter.invalidEmail);
        return;
      }

      setStatus("done");
      setEmail("");
      setMessage(dict.newsletter.success);
      trackEvent("newsletter_subscribed", { locale });
    } catch {
      setStatus("error");
      setMessage(dict.newsletter.invalidEmail);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-10 sm:px-10 sm:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-2 lg:col-span-7">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {dict.newsletter.heading}
            </h2>
            <p className="text-base text-[var(--text-secondary)]">{dict.newsletter.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row lg:col-span-5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={dict.newsletter.placeholder}
              className="h-11 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === "loading"}
              className="h-11 rounded-xl bg-[var(--cta-bg)] px-5 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors duration-150"
            >
              {status === "loading" ? dict.newsletter.subscribing : dict.newsletter.cta}
            </button>
          </form>
        </div>

        {message && (
          <p
            className={
              status === "done"
                ? "mt-4 text-sm text-emerald-700 dark:text-emerald-400"
                : "mt-4 text-sm text-red-600 dark:text-red-400"
            }
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
