import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
        Page not found
      </h1>
      <p className="mt-3 text-base text-[var(--text-secondary)]">
        The page you requested does not exist or has been removed.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)]"
        >
          Return home
        </Link>
        <Link
          href="/skills"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Browse Skills
        </Link>
        <Link
          href="/publish"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          Submit Skill
        </Link>
      </div>
    </div>
  );
}
