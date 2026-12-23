"use client";

import type React from "react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { type PlanId, siteConfig } from "@/config/site";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: "user" | "admin";
  plan: PlanId;
  credits: number;
  isDemo: boolean;
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  supabaseEnabled: boolean;
  refreshCredits: () => Promise<void>;
  signInDemo: () => void;
  signOut: () => Promise<void>;
}

const DEMO_USER_STORAGE = `${siteConfig.brand.slug}_demo_session`;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshCredits = useCallback(async () => {
    try {
      const res = await fetch("/api/credits", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser((prev) =>
        prev
          ? {
              ...prev,
              credits: typeof data.balance === "number" ? data.balance : prev.credits,
              plan: data.plan ?? prev.plan,
            }
          : prev,
      );
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = createBrowserSupabaseClient();

    if (!supabase) {
      try {
        const raw = localStorage.getItem(DEMO_USER_STORAGE);
        if (raw && active) {
          setUser(JSON.parse(raw) as SessionUser);
        }
      } catch {
        // ignore
      }
      if (active) setLoading(false);
      return () => {
        active = false;
      };
    }

    const client = supabase;

    async function loadUser() {
      const {
        data: { user: authUser },
      } = await client.auth.getUser();

      if (!active) return;

      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      const { data: profile } = await client
        .from("profiles")
        .select("role, plan, credit_balance, full_name, avatar_url")
        .eq("id", authUser.id)
        .maybeSingle();

      if (!active) return;

      setUser({
        id: authUser.id,
        email: authUser.email ?? "",
        fullName:
          profile?.full_name ??
          authUser.user_metadata?.full_name ??
          authUser.user_metadata?.name ??
          null,
        avatarUrl: profile?.avatar_url ?? authUser.user_metadata?.avatar_url ?? null,
        role: profile?.role === "admin" ? "admin" : "user",
        plan: (profile?.plan as PlanId) ?? "free",
        credits: profile?.credit_balance ?? siteConfig.quotas.signupBonusCredits,
        isDemo: false,
      });
      setLoading(false);
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    // Live Supabase Realtime sync for credit_balance & plan updates
    const realtimeChannel = supabase
      .channel("profile-live-sync")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles" },
        (payload) => {
          const updated = payload.new as {
            id?: string;
            credit_balance?: number;
            plan?: PlanId;
          };
          setUser((prev) => {
            if (!prev || prev.id !== updated.id) return prev;
            return {
              ...prev,
              credits:
                typeof updated.credit_balance === "number" ? updated.credit_balance : prev.credits,
              plan: updated.plan ?? prev.plan,
            };
          });
        },
      )
      .subscribe();

    return () => {
      active = false;
      subscription.unsubscribe();
      void supabase.removeChannel(realtimeChannel);
    };
  }, []);

  const signInDemo = useCallback(() => {
    const demoUser: SessionUser = {
      id: "demo-user",
      email: siteConfig.brand.supportEmail,
      fullName: "Demo Founder",
      avatarUrl: null,
      role: "admin",
      plan: "pro",
      credits: siteConfig.quotas.signupBonusCredits,
      isDemo: true,
    };
    setUser(demoUser);
    try {
      localStorage.setItem(DEMO_USER_STORAGE, JSON.stringify(demoUser));
    } catch {
      // ignore
    }
    void refreshCredits();
  }, [refreshCredits]);

  const signOut = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(DEMO_USER_STORAGE);
    } catch {
      // ignore
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        supabaseEnabled,
        refreshCredits,
        signInDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
