import { cookies } from "next/headers";
import Link from "next/link";
import { getDictionary, LOCALE_COOKIE, normalizeLocale } from "@/lib/i18n";

export default async function NotFound() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const dict = getDictionary(locale);
  const isZh = locale === "zh";

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-mono text-sm font-semibold text-[var(--accent)]">404</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
        {dict.notFound.title}
      </h1>
      <p className="mt-3 text-base text-[var(--text-secondary)]">{dict.notFound.body}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
        >
          {dict.notFound.goHome}
        </Link>
        <Link
          href="/skills"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
        >
          {isZh ? "浏览 Skill 市场" : "Browse Skills"}
        </Link>
        <Link
          href="/publish"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
        >
          {isZh ? "提交 Skill" : "Submit Skill"}
        </Link>
      </div>
    </div>
  );
}
