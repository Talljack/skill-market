"use client";

import { KeyRound, Mail, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";
import { OPEN_AUTH_EVENT, type OpenAuthDetail } from "@/lib/auth/events";
import { useAuth } from "@/lib/auth/provider";
import { useI18n } from "@/lib/i18n/provider";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export default function AuthModal() {
  const { dict, locale } = useI18n();
  const { supabaseEnabled, signInDemo } = useAuth();
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const canMagic = siteConfig.auth.providers.emailMagicLink;
  const canPassword = siteConfig.auth.providers.emailPassword;
  const [mode, setMode] = useState<"magic" | "password">(canMagic ? "magic" : "password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onOpen = (event: Event) => {
      const custom = event as CustomEvent<OpenAuthDetail>;
      setNotice(custom.detail?.notice ?? null);
      setStatus("idle");
      setErrorMsg(null);
      setOpen(true);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener(OPEN_AUTH_EVENT, onOpen);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_AUTH_EVENT, onOpen);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!open) return null;

  const handleOAuth = async (provider: "google" | "github") => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      if (siteConfig.auth.demoModeFallback) {
        signInDemo();
        setOpen(false);
      }
      return;
    }
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      window.location.pathname,
    )}`;
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      if (siteConfig.auth.demoModeFallback) {
        signInDemo();
        setOpen(false);
      }
      return;
    }

    setStatus("sending");
    setErrorMsg(null);
    const nextPath = encodeURIComponent(window.location.pathname || "/app");

    if (mode === "password" && canPassword) {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        const signUpRes = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${nextPath}`,
          },
        });
        if (signUpRes.error) {
          setStatus("error");
          setErrorMsg(signUpRes.error.message);
          return;
        }
        setStatus("sent");
        return;
      }
      setOpen(false);
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${nextPath}`,
      },
    });

    if (error) {
      setStatus("error");
      setErrorMsg(error.message);
    } else {
      setStatus("sent");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="auth-modal-title"
              className="text-xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              {dict.auth.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{dict.auth.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={dict.auth.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {notice && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-800 dark:text-amber-200">
            {notice}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          {!supabaseEnabled && siteConfig.auth.demoModeFallback && (
            <button
              type="button"
              onClick={() => {
                signInDemo();
                setOpen(false);
              }}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[var(--cta-bg)] px-4 text-sm font-semibold text-[var(--cta-text)] hover:bg-[var(--cta-hover)] transition-colors duration-150"
            >
              {dict.auth.demoSignIn}
            </button>
          )}

          {siteConfig.auth.providers.google && (
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
            >
              {dict.auth.continueGoogle}
            </button>
          )}

          {siteConfig.auth.providers.github && (
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors duration-150"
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

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.auth.emailPlaceholder}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
              {mode === "password" && canPassword && (
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={locale === "zh" ? "密码（至少 6 位）" : "Password (min 6 chars)"}
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                />
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 text-sm font-semibold text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-50 transition-opacity duration-150"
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
