"use client";

import { KeyRound, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const { supabaseEnabled, signInDemo } = useAuth();
  const canMagic = siteConfig.auth.providers.emailMagicLink;
  const canPassword = siteConfig.auth.providers.emailPassword;

  const [mode, setMode] = useState<"magic" | "password">(canMagic ? "magic" : "password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "github") => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      if (siteConfig.auth.demoModeFallback) {
        signInDemo();
        router.push("/app");
      }
      return;
    }
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/app` },
    });
  };

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      if (siteConfig.auth.demoModeFallback) {
        signInDemo();
        router.push("/app");
      }
      return;
    }

    setStatus("sending");
    setErrorMsg(null);

    if (mode === "password" && canPassword) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        const signUpRes = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/app` },
        });
        if (signUpRes.error) {
          setStatus("error");
          setErrorMsg(signUpRes.error.message);
          return;
        }
        setStatus("sent");
        return;
      }
      router.push("/app");
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/app` },
    });
    if (error) {
      setStatus("error");
      setErrorMsg(error.message);
    } else {
      setStatus("sent");
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-14">
      <div className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {dict.auth.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{dict.auth.subtitle}</p>

        <div className="mt-6 space-y-2.5">
          {!supabaseEnabled && siteConfig.auth.demoModeFallback && (
            <button
              type="button"
              onClick={() => {
                signInDemo();
                router.push("/app");
              }}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)]"
            >
              {dict.auth.demoSignIn}
            </button>
          )}

          {siteConfig.auth.providers.google && (
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              className="flex h-11 w-full items-center justify-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {dict.auth.continueGoogle}
            </button>
          )}

          {siteConfig.auth.providers.github && (
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              className="flex h-11 w-full items-center justify-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {dict.auth.continueGithub}
            </button>
          )}
        </div>

        {(canMagic || canPassword) && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span>{dict.auth.orEmail}</span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            {canMagic && canPassword && (
              <div className="mb-3 grid grid-cols-2 rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setMode("magic")}
                  className={cn(
                    "rounded-lg py-1.5 transition-colors duration-150",
                    mode === "magic"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  {locale === "zh" ? "免密魔法链接" : "Magic Link"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("password")}
                  className={cn(
                    "rounded-lg py-1.5 transition-colors duration-150",
                    mode === "password"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  {locale === "zh" ? "邮箱密码登录" : "Email & Password"}
                </button>
              </div>
            )}

            <form onSubmit={handleEmail} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.auth.emailPlaceholder}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              {mode === "password" && canPassword && (
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={locale === "zh" ? "密码（至少 6 位）" : "Password (min 6 chars)"}
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 text-sm font-semibold text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50"
              >
                {mode === "password" && canPassword ? (
                  <KeyRound className="h-4 w-4" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                <span>
                  {status === "sending"
                    ? dict.auth.sending
                    : mode === "password" && canPassword
                      ? locale === "zh"
                        ? "登录 / 注册"
                        : "Sign in or Sign up"
                      : dict.auth.sendMagicLink}
                </span>
              </button>
            </form>
          </>
        )}

        {status === "sent" && (
          <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-400">
            {dict.auth.magicLinkSent}
          </p>
        )}
        {errorMsg && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{errorMsg}</p>}
      </div>
    </div>
  );
}
