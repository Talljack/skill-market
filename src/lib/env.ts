import { z } from "zod";

const optionalStr = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined);

const serverEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: optionalStr,
  NEXT_PUBLIC_SUPABASE_URL: optionalStr,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalStr,
  SUPABASE_SERVICE_ROLE_KEY: optionalStr,

  AI_DEFAULT_PROVIDER: z.enum(["openai", "anthropic", "google"]).optional().catch("openai"),
  OPENAI_API_KEY: optionalStr,
  OPENAI_BASE_URL: optionalStr,
  OPENAI_MODEL: optionalStr,
  ANTHROPIC_API_KEY: optionalStr,
  ANTHROPIC_MODEL: optionalStr,
  GOOGLE_GENERATIVE_AI_API_KEY: optionalStr,
  GOOGLE_MODEL: optionalStr,
  TAVILY_API_KEY: optionalStr,

  STRIPE_SECRET_KEY: optionalStr,
  STRIPE_WEBHOOK_SECRET: optionalStr,
  STRIPE_PRICE_MONTHLY: optionalStr,
  STRIPE_PRICE_YEARLY: optionalStr,
  STRIPE_PRICE_LIFETIME: optionalStr,
  STRIPE_PRICE_CREDITS_500: optionalStr,

  CREEM_API_KEY: optionalStr,
  CREEM_WEBHOOK_SECRET: optionalStr,
  CREEM_PRODUCT_MONTHLY: optionalStr,
  CREEM_PRODUCT_YEARLY: optionalStr,
  CREEM_PRODUCT_LIFETIME: optionalStr,
  CREEM_PRODUCT_CREDITS_500: optionalStr,

  RESEND_API_KEY: optionalStr,
  RESEND_FROM_EMAIL: optionalStr,
  CRON_SECRET: optionalStr,
  ADMIN_EMAILS: optionalStr,
  SENTRY_DSN: optionalStr,

  GITHUB_TOKEN: optionalStr,
  SKILL_MARKET_GITHUB_REPO: optionalStr,
  SKILL_MARKET_GITHUB_BRANCH: optionalStr,
  SKILL_MARKET_SKILLS_PATH: optionalStr,
  SKILL_MARKET_ADMIN_TOKEN: optionalStr,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Typed, zero-throw server environment accessor.
 * Missing keys stay `undefined` so the template boots cleanly in Demo Mode.
 */
export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse(process.env);
}

export function getPublicSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function getAdminSupabaseEnv(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}
