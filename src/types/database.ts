export type UserRole = "user" | "admin";
export type PlanTier = "free" | "pro" | "lifetime";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  plan: PlanTier;
  subscription_status: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  credit_balance: number;
  locale: "en" | "zh";
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  user_id: string;
  sku: string;
  amount_cents: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded";
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface CreditLedgerRow {
  id: string;
  user_id: string;
  delta: number;
  balance_after: number;
  reason: string;
  reference_id: string | null;
  created_at: string;
}

export interface AiGenerationRow {
  id: string;
  user_id: string | null;
  preset_id: string;
  provider: string;
  model: string;
  prompt: string;
  output: string;
  credits_used: number;
  latency_ms: number | null;
  created_at: string;
}

export interface ApiKeyRow {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface UserFileRow {
  id: string;
  user_id: string;
  bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}
