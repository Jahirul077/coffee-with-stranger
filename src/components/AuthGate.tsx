"use client";

import { useState } from "react";
import {
  BellRing,
  Coffee,
  Globe,
  Lock,
  MapPin,
  MessageSquareOff,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import type { Locale, ThemeMode } from "@/types/coffee";
import type { LiveStateResponse } from "@/lib/server/types";

interface AuthGateProps {
  locale: Locale;
  theme: ThemeMode;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
  onAuthenticated: (state: LiveStateResponse) => void;
}

export function AuthGate({
  locale,
  theme,
  onToggleLocale,
  onToggleTheme,
  onAuthenticated,
}: AuthGateProps) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("24");
  const [area, setArea] = useState("Gulshan, Dhaka");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEn = locale === "en";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { email, password, name, age: Number(age), area }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isEn ? "Authentication failed." : "লগইন ব্যর্থ হয়েছে।"));
        return;
      }
      if (data.state) {
        onAuthenticated(data.state as LiveStateResponse);
      }
    } catch {
      setError(
        isEn
          ? "Network error. Please try again."
          : "নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--fg)] transition-colors duration-200">
      {/* Top Bar */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-base font-bold leading-tight">
                {isEn ? "Coffee with Stranger" : "কফি উইথ স্ট্রেঞ্জার"}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)]">
                {isEn ? "Live multi-user web app" : "লাইভ মাল্টি-ইউজার ওয়েব অ্যাপ"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLocale}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
              {isEn ? "বাংলা" : "EN"}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]"
              aria-label="Toggle theme"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_440px]">
        {/* Hero Pitch */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg-muted)] shadow-xs">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--emerald)]" />
            {isEn
              ? "Live server • Test with your friend in real time"
              : "লাইভ সার্ভার • বন্ধুর সাথে রিয়েলটাইম টেস্ট করুন"}
          </div>

          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            {isEn
              ? "Meet nearby for coffee. Keep your profile private until accept."
              : "কাছাকাছি কফিতে দেখা করুন। অ্যাক্সেপ্টের আগে প্রোফাইল থাকবে গোপন।"}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[var(--fg-muted)]">
            {isEn
              ? "Zero chat, zero leaks. Before a request is accepted, nearby strangers only see an anonymous alias, rough distance, coffee order, and hobbies. Full 10–12 photos & mutual live GPS unlock only after accepting."
              : "কোনো চ্যাট নেই, কোনো তথ্য লিক নেই। অ্যাক্সেপ্ট করার আগে কেউই আপনার নাম, ছবি, বায়ো বা আসল লোকেশন দেখতে পারবে না—শুধু কফি পছন্দ, শখ ও আনুমানিক দূরত্ব।"}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="web-card flex items-start gap-3 rounded-2xl p-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-sm font-semibold">
                  {isEn ? "Profile Locked Pre-Match" : "ম্যাচের আগে প্রোফাইল লকড"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  {isEn
                    ? "Enforced on the server — photos & details unlock only on accept."
                    : "সার্ভার লেভেলে লকড — অ্যাক্সেপ্ট করলেই ছবি ও নাম দেখাবে।"}
                </p>
              </div>
            </div>
            <div className="web-card flex items-start gap-3 rounded-2xl p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--emerald)]" />
              <div>
                <p className="text-sm font-semibold">
                  {isEn ? "Mutual Live GPS" : "দুজনের লাইভ GPS"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  {isEn
                    ? "Real device location syncs on OpenStreetMap after matching."
                    : "ম্যাচ হলে OpenStreetMap-এ আসল লাইভ লোকেশন দেখাবে।"}
                </p>
              </div>
            </div>
            <div className="web-card flex items-start gap-3 rounded-2xl p-4">
              <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-sm font-semibold">
                  {isEn ? "Instant Cancel Alerts" : "ক্যানসেল নোটিফিকেশন"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  {isEn
                    ? "Immediate alert if someone cancels, declines, or ends a meetup."
                    : "রিকোয়েস্ট ক্যানসেল বা বাতিল করলে সাথে সাথে মেসেজ পাবেন।"}
                </p>
              </div>
            </div>
            <div className="web-card flex items-start gap-3 rounded-2xl p-4">
              <MessageSquareOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--emerald)]" />
              <div>
                <p className="text-sm font-semibold">
                  {isEn ? "Zero Chat / EXIF Stripped" : "নো চ্যাট ও EXIF সেফটি"}
                </p>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  {isEn
                    ? "No messaging spam, and photo GPS metadata is stripped."
                    : "কোনো চ্যাট নেই এবং ছবির GPS ডেটা অটো মুছে ফেলা হয়।"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <div className="web-card rounded-3xl p-6 sm:p-7">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                mode === "register"
                  ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              {isEn ? "Create Account" : "নতুন অ্যাকাউন্ট"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                mode === "login"
                  ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              {isEn ? "Log In" : "লগইন"}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="text-xs font-semibold text-[var(--fg-muted)]">
                      {isEn ? "Your Name" : "আপনার নাম"}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={isEn ? "Alex Rahman" : "আপনার নাম"}
                      maxLength={40}
                      className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--fg-muted)]">
                      {isEn ? "Age (18+)" : "বয়স (১৮+)"}
                    </label>
                    <input
                      type="number"
                      required
                      min={18}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[var(--fg-muted)]">
                    {isEn ? "General Area (Public)" : "এলাকা (সাধারণ নাম)"}
                  </label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Gulshan, Dhaka"
                    maxLength={48}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {isEn ? "Email" : "ইমেইল"}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {isEn ? "Password (min 6 chars)" : "পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              {submitting
                ? isEn
                  ? "Please wait…"
                  : "অপেক্ষা করুন…"
                : mode === "register"
                ? isEn
                  ? "Start Live Coffee Radar"
                  : "অ্যাকাউন্ট খুলে শুরু করুন"
                : isEn
                ? "Log In"
                : "লগইন করুন"}
            </button>

            <p className="pt-1 text-center text-[11px] text-[var(--fg-soft)]">
              {isEn
                ? "Secured with scrypt password hashing & HttpOnly session cookies."
                : "scrypt পাসওয়ার্ড হ্যাশিং ও HttpOnly কুকি দিয়ে সুরক্ষিত।"}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
