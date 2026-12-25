export const en = {
  meta: {
    title: "SkillMarket | Personal Agent Skill Market",
    description:
      "Personal Agent Skill Market synced with GitHub: browse, search, author, and one-click install SKILL.md across Claude Code, Codex, and Antigravity.",
  },
  nav: {
    studio: "AI Studio",
    pricing: "Pricing",
    faq: "FAQ",
    dashboard: "Dashboard",
    signIn: "Sign in",
    startFree: "Sign in",
    searchHint: "Search or jump",
    toggleTheme: "Toggle color theme",
    toggleLang: "Switch language",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
  },
  hero: {
    headline: "Your Personal Agent Skill Market, synced directly with GitHub.",
    subtitle:
      "Host and share Claude Code, Codex, Cursor, and Antigravity skills in one GitHub repository — with instant search, raw SKILL.md endpoints, one-click install commands, and PR-based submissions.",
    primaryCta: "Open AI Studio",
    workbenchTitle: "AI Skill Workbench",
    workbenchDemoNote: "Demo streaming active (add any LLM key in .env.local for live models)",
    workbenchLiveNote: "Connected to live AI provider",
    runPrompt: "Generate",
    generating: "Streaming...",
    useSample: "Load sample",
    copyOutput: "Copy output",
    copied: "Copied",
    creditsCost: "credit",
    creditsCostPlural: "credits",
    guestRemaining: "Guest trial runs left today",
    outputPlaceholder:
      "Select a workflow preset above or enter your own prompt to test real-time streaming and credit metering.",
    signInToContinue: "Sign in for 50 free credits",
  },
  architecture: {
    heading: "Built for real revenue, not weekend demos",
    subtitle:
      "Every subsystem is wired end-to-end so you focus on your unique AI workflow instead of rebuilding auth, webhooks, and quota guards.",
    tabs: {
      ai: "AI & Credits",
      billing: "Stripe Loop",
      security: "Auth & Guardrails",
      growth: "i18n & SEO",
    },
    panels: {
      ai: {
        title: "Multi-provider streaming with atomic credit rollback",
        body: "Switch between OpenAI, Anthropic, and Google Gemini via one environment variable. Credits are reserved atomically before generation and automatically refunded if an upstream provider fails.",
        points: [
          "Guest IP-hashed trial quota (2/day) converts visitors before sign-up",
          "Append-only PostgreSQL credit ledger with FIFO balance tracking",
          "Zero-key Demo Streaming mode lets you develop and preview offline",
        ],
      },
      billing: {
        title: "Five-piece Stripe loop that protects Lifetime buyers",
        body: "Authenticated checkout with dynamic price_data fallback, idempotent five-event webhook fulfillment, Customer Billing Portal, and automatic subscription cancellation before account deletion.",
        points: [
          "Idempotent fulfillment prevents double-granting credits on Stripe retries",
          "Subscription cancellation never downgrades Lifetime plan holders",
          "One-click JSON data export and safe account deletion built in",
        ],
      },
      security: {
        title: "Modal-first OAuth and fail-closed server boundaries",
        body: "Google, GitHub, and Email Magic Link auth open inside a lazy-loaded modal whenever a protected action returns 401. Cron routes and admin endpoints fail closed by default.",
        points: [
          "Server-side paywall and input guardrails reject abuse with 0 credit loss",
          "Supabase Row-Level Security isolates every user's ledger and history",
          "Single-command verification script audits types, tests, and build",
        ],
      },
      growth: {
        title: "Bilingual i18n, zero-FOUC theme, and technical SEO",
        body: "English and Chinese dictionaries stay synchronized by automated tests. Synchronous head scripting eliminates light/dark flash, while dynamic OpenGraph images, sitemap, and robots ship pre-wired.",
        points: [
          "Cookie-persisted SSR locale switcher with zero layout shift",
          "390px mobile-verified layout with accessible drawer and modals",
          "Config-driven branding via site.ts and one-command bootstrap CLI",
        ],
      },
    },
  },
  workflow: {
    heading: "From clone to live Stripe checkout in three steps",
    step1Title: "Bootstrap your brand",
    step1Body:
      "Run the bootstrap script to set your product name, domain, support email, and pricing SKUs across the entire codebase.",
    step2Title: "Connect Supabase, Stripe, and one LLM key",
    step2Body:
      "Paste the schema into Supabase SQL Editor, add your environment variables, and verify with the built-in health check.",
    step3Title: "Customize presets and deploy to Vercel",
    step3Body:
      "Replace the three starter AI presets in site.ts with your domain prompts, run pnpm verify, and deploy.",
    copyCli: "Copy command",
  },
  pricing: {
    heading: "Transparent pricing built for conversion",
    subtitle:
      "Clean price anchoring between monthly trial, discounted annual, and early-bird lifetime access, plus one-time credit packs.",
    billingMonthly: "Monthly",
    billingYearly: "Yearly (Save 45%)",
    perMonth: "/mo",
    perYear: "/yr",
    oneTime: "one-time",
    plans: {
      free: {
        name: "Starter",
        price: "$0",
        description: "Test the AI workspace and verify your workflow with zero commitment.",
        cta: "Start free",
        features: [
          "50 signup bonus credits",
          "10 AI generations per day",
          "All 3 built-in workflow presets",
          "JSON history export anytime",
        ],
      },
      pro: {
        name: "Pro",
        description:
          "For builders and teams shipping daily with higher throughput and priority models.",
        cta: "Upgrade to Pro",
        features: [
          "1,000 monthly / 15,000 yearly credits",
          "100 AI generations per day",
          "OpenAI, Anthropic & Gemini routing",
          "Self-serve Stripe Billing Portal",
        ],
      },
      lifetime: {
        name: "Early-Bird Lifetime",
        description: "Pay once, keep Pro status forever, and start with a 50,000-credit reserve.",
        cta: "Get Lifetime Access",
        features: [
          "50,000 credits included upfront",
          "Permanent Lifetime plan protection",
          "All future presets and model adapters",
          "Priority email support",
        ],
      },
    },
    topup: {
      title: "Need extra credits without a subscription?",
      subtitle:
        "Add 500 one-time credits to any Free, Pro, or Lifetime account. Credits never expire.",
      cta: "Buy 500 Credits ($5)",
    },
    trust: {
      guarantee: "7-day money-back guarantee",
      stripe: "Secured by Stripe Checkout",
      export: "Export or delete your data anytime",
    },
    checkoutError: "Unable to start checkout right now.",
    demoCheckoutNotice:
      "Stripe is in Demo Mode. Configure STRIPE_SECRET_KEY in .env.local for live Checkout.",
  },
  faq: {
    heading: "Frequently asked questions",
    items: [
      {
        q: "How do I install a Skill into my AI coding agent?",
        a: "Open any Skill page and copy the one-line `npx skills add Talljack/skill-market --skill <slug>` or `curl` command into `~/.agents/skills/`. Works out of the box with Claude Code, Codex, Cursor, OpenCode, and Antigravity.",
      },
      {
        q: "How can community members submit a Skill? Do I need an account?",
        a: "No account or login required. Open the Publish page, paste a GitHub repo or `SKILL.md` URL to auto-fill the form, and submit — the server automatically opens a review Pull Request on `Talljack/skill-market` and publishes it once merged.",
      },
      {
        q: "What fields and sections are required when submitting a Skill?",
        a: "Submissions require a kebab-case slug, display name, trigger description, category, SemVer version, at least one tag, author handle, compatible agents, and three standard sections: `## When to Use`, `## Step-by-Step SOP`, and `## Guardrails`.",
      },
      {
        q: "Can I self-host my own SkillMarket?",
        a: "Yes. SkillMarket is open-source under the MIT license. Fork `Talljack/skill-market`, point `src/config/site.ts` to your GitHub repository, and deploy to Vercel with zero database required.",
      },
    ],
  },
  newsletter: {
    heading: "Get release notes and AI SaaS architecture updates",
    subtitle:
      "Practical notes on shipping, billing reliability, and cost control. Unsubscribe in one click.",
    placeholder: "you@company.com",
    cta: "Subscribe",
    subscribing: "Subscribing...",
    success: "Subscribed. Check your inbox soon.",
    invalidEmail: "Please enter a valid email address.",
  },
  studio: {
    title: "AI Studio",
    subtitle: "Run multi-provider prompts with real-time streaming and credit tracking.",
    presetsHeading: "Workflow presets",
    historyHeading: "Recent runs",
    noHistory: "Your generated outputs in this session will appear here.",
    clearHistory: "Clear",
    balanceLabel: "Credits",
    planLabel: "Plan",
    modelLabel: "Provider",
    promptLabel: "Prompt",
    outputLabel: "Output",
    regenerate: "Regenerate",
    upgradeCta: "Add credits",
  },
  dashboard: {
    title: "Account & Billing",
    subtitle: "Manage your subscription, credit ledger, and personal data.",
    planCardTitle: "Current plan",
    creditsCardTitle: "Credit balance",
    modeCardTitle: "Environment",
    manageBilling: "Open Billing Portal",
    upgradePlan: "View plans",
    exportData: "Export JSON data",
    deleteAccount: "Delete account",
    deleteConfirmTitle: "Delete your account permanently?",
    deleteConfirmBody:
      "Any active Stripe subscriptions will be canceled immediately, and your profile, credit ledger, and history will be removed.",
    deleteConfirmAction: "Confirm deletion",
    cancel: "Cancel",
    ledgerTitle: "Credit ledger",
    ledgerEmpty: "No credit transactions recorded yet.",
    colDate: "Date",
    colReason: "Event",
    colDelta: "Change",
    colBalance: "Balance",
    demoBanner:
      "Running in local Demo Mode (Supabase env vars not set). Sign in and billing actions preview safely without external charges.",
  },
  auth: {
    title: "Sign in to continue",
    subtitle: "Sync your AI history, claim 50 free credits, and manage billing.",
    continueGoogle: "Continue with Google",
    continueGithub: "Continue with GitHub",
    orEmail: "Or continue with email",
    emailPlaceholder: "name@company.com",
    sendMagicLink: "Send magic link",
    sending: "Sending...",
    magicLinkSent: "Check your email for a one-click sign-in link.",
    demoSignIn: "Enter Demo Session (No Supabase required)",
    signOut: "Sign out",
    authRequiredNotice: "Please sign in to continue with this action.",
    close: "Close",
  },
  command: {
    placeholder: "Search skills by name, tag, author, or action...",
    noResults: "No matching skills or actions.",
    groupPages: "Pages",
    groupActions: "Actions",
    openStudio: "Open AI Studio",
    openDashboard: "Open Account & Billing",
    openPricing: "View Pricing",
    switchTheme: "Toggle Light / Dark theme",
    switchLang: "Switch English / 中文",
  },
  footer: {
    mission:
      "An open-source, GitHub-backed AI Agent Skills marketplace — browse, preview, and one-click install anywhere.",
    colProduct: "Product",
    colResources: "Resources",
    colLegal: "Legal",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    refund: "Refund Policy",
    health: "System Health",
    rights: "All rights reserved.",
  },
  legal: {
    lastUpdated: "Last updated",
    backHome: "Back to home",
  },
  notFound: {
    title: "Page not found",
    body: "The page you requested does not exist or has moved.",
    goHome: "Return home",
    goStudio: "Open AI Studio",
    goPricing: "View pricing",
  },
};

export type Dictionary = typeof en;
