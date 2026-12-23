import crypto from "node:crypto";
import { createAdminSupabaseClient } from "./admin.ts";

export interface ApiKeySummary {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface StoredMemoryKey extends ApiKeySummary {
  userId: string;
  keyHash: string;
  revokedAt: string | null;
}

const memoryKeys = new Map<string, StoredMemoryKey>();

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generateRawApiKey(): { rawKey: string; prefix: string; hash: string } {
  const token = crypto.randomBytes(24).toString("base64url");
  const rawKey = `ak_live_${token}`;
  const prefix = rawKey.slice(0, 14);
  return { rawKey, prefix, hash: hashApiKey(rawKey) };
}

export async function listUserApiKeys(userId: string): Promise<ApiKeySummary[]> {
  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const { data } = await admin
      .from("api_keys")
      .select("id, name, key_prefix, last_used_at, created_at")
      .eq("user_id", userId)
      .is("revoked_at", null)
      .order("created_at", { ascending: false });

    return (data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      keyPrefix: r.key_prefix,
      lastUsedAt: r.last_used_at,
      createdAt: r.created_at,
    }));
  }

  return Array.from(memoryKeys.values())
    .filter((k) => k.userId === userId && !k.revokedAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(({ id, name, keyPrefix, lastUsedAt, createdAt }) => ({
      id,
      name,
      keyPrefix,
      lastUsedAt,
      createdAt,
    }));
}

export async function createUserApiKey(
  userId: string,
  name: string,
): Promise<{ key: ApiKeySummary; plaintext: string }> {
  const { rawKey, prefix, hash } = generateRawApiKey();
  const cleanName = name.trim().slice(0, 60) || "Default Key";

  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const { data, error } = await admin
      .from("api_keys")
      .insert({
        user_id: userId,
        name: cleanName,
        key_prefix: prefix,
        key_hash: hash,
      })
      .select("id, name, key_prefix, last_used_at, created_at")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create API key.");
    }

    return {
      key: {
        id: data.id,
        name: data.name,
        keyPrefix: data.key_prefix,
        lastUsedAt: data.last_used_at,
        createdAt: data.created_at,
      },
      plaintext: rawKey,
    };
  }

  const record: StoredMemoryKey = {
    id: `key-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    name: cleanName,
    keyPrefix: prefix,
    keyHash: hash,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date().toISOString(),
  };
  memoryKeys.set(record.id, record);

  return {
    key: {
      id: record.id,
      name: record.name,
      keyPrefix: record.keyPrefix,
      lastUsedAt: record.lastUsedAt,
      createdAt: record.createdAt,
    },
    plaintext: rawKey,
  };
}

export async function revokeUserApiKey(userId: string, keyId: string): Promise<boolean> {
  const admin = createAdminSupabaseClient();
  if (admin && userId !== "demo-user") {
    const { error } = await admin
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", keyId)
      .eq("user_id", userId);
    return !error;
  }

  const existing = memoryKeys.get(keyId);
  if (!existing || existing.userId !== userId) return false;
  existing.revokedAt = new Date().toISOString();
  return true;
}

export async function verifyApiKeyBearer(rawKey: string): Promise<{
  ok: boolean;
  userId?: string;
  keyId?: string;
}> {
  if (!rawKey.startsWith("ak_live_")) {
    return { ok: false };
  }
  const hash = hashApiKey(rawKey);
  const admin = createAdminSupabaseClient();

  if (admin) {
    const { data } = await admin
      .from("api_keys")
      .select("id, user_id")
      .eq("key_hash", hash)
      .is("revoked_at", null)
      .maybeSingle();

    if (data) {
      await admin
        .from("api_keys")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", data.id);
      return { ok: true, userId: data.user_id, keyId: data.id };
    }
  }

  for (const key of memoryKeys.values()) {
    if (key.keyHash === hash && !key.revokedAt) {
      key.lastUsedAt = new Date().toISOString();
      return { ok: true, userId: key.userId, keyId: key.id };
    }
  }

  return { ok: false };
}
