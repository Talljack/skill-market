"use client";

const STACK_ITEMS = [
  "Next.js 15 App Router",
  "Supabase Auth & RLS",
  "Supabase Postgres & Realtime",
  "Supabase Storage",
  "Vercel AI SDK",
  "OpenAI · Claude · Gemini",
  "Stripe 5-Event Billing",
  "Scoped API Keys (/api/v1)",
  "Resend Email",
  "Tailwind CSS v4",
];

export function StackMarquee() {
  const doubled = [...STACK_ITEMS, ...STACK_ITEMS];

  return (
    <div className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 py-5">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="marquee-mask overflow-hidden">
          <div className="marquee-track flex items-center gap-8">
            {doubled.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex items-center gap-8 whitespace-nowrap shrink-0"
              >
                <span className="text-sm font-semibold tracking-tight text-[var(--text-secondary)]">
                  {item}
                </span>
                <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[var(--accent)]/60" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
