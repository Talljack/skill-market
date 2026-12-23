import { type PlanId, siteConfig } from "../../config/site.ts";
import { createAdminSupabaseClient } from "../supabase/admin.ts";

export interface LedgerEntry {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  referenceId: string | null;
  createdAt: string;
}

export interface ConsumeResult {
  ok: boolean;
  balance: number;
  remainingGuestRuns?: number;
  error?: string;
}

interface MemoryAccount {
  plan: PlanId;
  balance: number;
  ledger: LedgerEntry[];
  dailyCount: number;
  dailyKey: string;
}

const memoryAccounts = new Map<string, MemoryAccount>();
const guestDailyUsage = new Map<string, { day: string; count: number }>();

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getOrCreateMemoryAccount(userId: string): MemoryAccount {
  const existing = memoryAccounts.get(userId);
  const day = todayKey();
  if (existing) {
    if (existing.dailyKey !== day) {
      existing.dailyKey = day;
      existing.dailyCount = 0;
    }
    return existing;
  }

  const created: MemoryAccount = {
    plan: userId === "demo-user" ? "pro" : "free",
    balance: siteConfig.quotas.signupBonusCredits,
    dailyCount: 0,
    dailyKey: day,
    ledger: [
      {
        id: `init-${userId}`,
        delta: siteConfig.quotas.signupBonusCredits,
        balanceAfter: siteConfig.quotas.signupBonusCredits,
        reason: "signup_bonus",
        referenceId: userId,
        createdAt: new Date().toISOString(),
      },
    ],
  };
  memoryAccounts.set(userId, created);
  return created;
}

export function resetMemoryLedgerForTests() {
  memoryAccounts.clear();
  guestDailyUsage.clear();
}

export function checkAndConsumeGuestQuota(ipHash: string): ConsumeResult {
  const day = todayKey();
  const entry = guestDailyUsage.get(ipHash);
  const currentCount = entry && entry.day === day ? entry.count : 0;

  if (currentCount >= siteConfig.quotas.guestDailyLimit) {
    return {
      ok: false,
      balance: 0,
      remainingGuestRuns: 0,
      error: "Guest daily trial limit reached. Sign in to get 50 free credits.",
    };
  }

  const nextCount = currentCount + 1;
  guestDailyUsage.set(ipHash, { day, count: nextCount });
  return {
    ok: true,
    balance: 0,
    remainingGuestRuns: Math.max(0, siteConfig.quotas.guestDailyLimit - nextCount),
  };
}

export function refundGuestQuota(ipHash: string) {
  const day = todayKey();
  const entry = guestDailyUsage.get(ipHash);
  if (entry && entry.day === day && entry.count > 0) {
    guestDailyUsage.set(ipHash, { day, count: entry.count - 1 });
  }
}

export async function consumeUserCredits(
  userId: string,
  cost: number,
  reason = "ai_generation",
  referenceId?: string,
): Promise<ConsumeResult> {
  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const { data, error } = await admin.rpc("consume_credits", {
      p_user_id: userId,
      p_cost: cost,
      p_reason: reason,
      p_reference_id: referenceId ?? null,
      p_free_daily_limit: siteConfig.quotas.freeDailyLimit,
      p_pro_daily_limit: siteConfig.quotas.proDailyLimit,
    });

    if (error) {
      return { ok: false, balance: 0, error: "Failed to reserve credits." };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.ok) {
      const errMsg =
        row?.reason_code === "daily_limit_reached"
          ? "Daily generation limit reached for your current plan."
          : "Insufficient credits. Upgrade or top up credits to continue.";
      return {
        ok: false,
        balance: row?.balance ?? 0,
        error: errMsg,
      };
    }

    return { ok: true, balance: row.balance };
  }

  const account = getOrCreateMemoryAccount(userId);
  const dailyLimit =
    account.plan === "free" ? siteConfig.quotas.freeDailyLimit : siteConfig.quotas.proDailyLimit;

  if (account.dailyCount >= dailyLimit) {
    return {
      ok: false,
      balance: account.balance,
      error: "Daily generation limit reached for your current plan.",
    };
  }

  if (account.balance < cost) {
    return {
      ok: false,
      balance: account.balance,
      error: "Insufficient credits. Upgrade or top up credits to continue.",
    };
  }

  account.balance -= cost;
  account.dailyCount += 1;
  account.ledger.unshift({
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    delta: -cost,
    balanceAfter: account.balance,
    reason,
    referenceId: referenceId ?? null,
    createdAt: new Date().toISOString(),
  });

  return { ok: true, balance: account.balance };
}

export async function refundUserCredits(
  userId: string,
  amount: number,
  reason = "ai_error_refund",
  referenceId?: string,
): Promise<number> {
  if (amount <= 0) return 0;

  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const { data } = await admin.rpc("grant_credits", {
      p_user_id: userId,
      p_amount: amount,
      p_reason: reason,
      p_reference_id: referenceId ?? null,
    });
    return typeof data === "number" ? data : 0;
  }

  const account = getOrCreateMemoryAccount(userId);
  account.balance += amount;
  account.dailyCount = Math.max(0, account.dailyCount - 1);
  account.ledger.unshift({
    id: `rf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    delta: amount,
    balanceAfter: account.balance,
    reason,
    referenceId: referenceId ?? null,
    createdAt: new Date().toISOString(),
  });
  return account.balance;
}

export async function grantUserCredits(
  userId: string,
  amount: number,
  reason: string,
  referenceId?: string,
): Promise<number> {
  return refundUserCredits(userId, amount, reason, referenceId);
}

export async function getUserLedgerSnapshot(userId: string): Promise<{
  plan: PlanId;
  balance: number;
  ledger: LedgerEntry[];
}> {
  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const [{ data: profile }, { data: rows }] = await Promise.all([
      admin.from("profiles").select("plan, credit_balance").eq("id", userId).maybeSingle(),
      admin
        .from("credit_ledger")
        .select("id, delta, balance_after, reason, reference_id, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

    return {
      plan: (profile?.plan as PlanId) ?? "free",
      balance: profile?.credit_balance ?? 0,
      ledger: (rows ?? []).map((r) => ({
        id: r.id,
        delta: r.delta,
        balanceAfter: r.balance_after,
        reason: r.reason,
        referenceId: r.reference_id,
        createdAt: r.created_at,
      })),
    };
  }

  const account = getOrCreateMemoryAccount(userId);
  return {
    plan: account.plan,
    balance: account.balance,
    ledger: account.ledger.slice(0, 25),
  };
}
