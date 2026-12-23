import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAdminSupabaseEnv } from "../env.ts";

let adminClient: SupabaseClient | null = null;

export function createAdminSupabaseClient(): SupabaseClient | null {
  const env = getAdminSupabaseEnv();
  if (!env) return null;
  if (!adminClient) {
    adminClient = createClient(env.url, env.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return adminClient;
}
