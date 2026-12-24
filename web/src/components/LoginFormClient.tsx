"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Info, Loader2, ShieldCheck } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import SafeImage from "@/components/SafeImage";
import { useAuth } from "@/components/AuthProvider";
import { roleMetadata } from "@/data/healthcare";
import type { UserRole } from "@/types/healthcare";

function parseRole(raw: string | null): UserRole {
  if (raw === "hospital" || raw === "ambulance" || raw === "patient") {
    return raw;
  }
  return "patient";
}

export default function LoginFormClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { signIn, sendPasswordReset, authMode } = useAuth();

  const role = parseRole(searchParams.get("role"));
  const meta = roleMetadata[role];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetFeedback, setResetFeedback] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSending, setResetSending] = useState(false);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 1) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signIn({
        email: trimmedEmail,
        password,
        role,
        rememberMe,
      });
      router.push(roleMetadata[profile.role].dashboardPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    setResetError("");
    setResetFeedback("");
    const trimmed = resetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResetError("Please enter a valid email address.");
      return;
    }
    setResetSending(true);
    try {
      const msg = await sendPasswordReset(trimmed);
      setResetFeedback(msg);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : "Reset request failed.");
    } finally {
      setResetSending(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800 lg:grid lg:grid-cols-12">
      {/* Form Column */}
      <div className="flex flex-col justify-between bg-white px-4 py-6 sm:px-8 lg:col-span-6 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <Link href="/">
            <BrandMark />
          </Link>
          <Link
            href="/get-started"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Portals
          </Link>
        </div>

        <div className="mx-auto my-10 w-full max-w-md">
          {/* Role Switcher */}
          <div className="mb-6 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(["patient", "hospital", "ambulance"] as UserRole[]).map((r) => (
              <Link
                key={r}
                href={`/login?role=${r}`}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-center text-xs font-medium transition-colors ${
                  role === r
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {roleMetadata[r].shortTitle.split(" ")[0]}
              </Link>
            ))}
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {forgotMode ? "Reset your password" : meta.ctaLogin}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {forgotMode
              ? "Enter your account email to request password reset instructions."
              : meta.description}
          </p>

          {authMode === "local-preview" && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C81]" aria-hidden="true" />
              <span>
                Local preview mode active — Firebase credentials are not configured
                in <code className="font-mono">.env.local</code>. Accounts are stored
                locally with salted SHA-256 hashing.
              </span>
            </div>
          )}

          {forgotMode ? (
            <form onSubmit={handleReset} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
              </div>

              {resetError && (
                <p role="alert" className="text-sm font-medium text-red-700">
                  {resetError}
                </p>
              )}
              {resetFeedback && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                  {resetFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={resetSending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A63] disabled:opacity-60"
              >
                {resetSending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Send Reset Instructions
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setResetError("");
                  setResetFeedback("");
                }}
                className="w-full text-center text-sm font-medium text-[#0F4C81] hover:underline"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignIn} noValidate className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setForgotMode(true);
                    }}
                    className="text-xs font-medium text-[#0F4C81] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A63] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {submitting ? "Signing in..." : "Sign In"}
              </button>
            </form>
          )}

          {!forgotMode && (
            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have a {role} account?{" "}
              <Link
                href={`/register?role=${role}`}
                className="font-semibold text-[#0F4C81] hover:underline"
              >
                Create account
              </Link>
            </p>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F4C81]" aria-hidden="true" />
            Role-scoped access: {role}
          </span>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-slate-800">Privacy</Link>
            <Link href="/terms" className="hover:text-slate-800">Terms</Link>
          </div>
        </div>
      </div>

      {/* Visual Column */}
      <div className="relative hidden lg:col-span-6 lg:block">
        <SafeImage
          src={meta.imageSrc}
          alt={meta.imageAlt}
          className="h-full w-full object-cover"
          fallbackLabel={meta.title}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-slate-950/15" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className="text-sm font-medium text-sky-200">{meta.title}</p>
          <h2 className="mt-2 max-w-md text-3xl font-bold leading-tight tracking-tight">
            One Request. Connected Healthcare.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-200">
            Securely access your Jeevanta workspace. Production deployments verify
            Firebase ID tokens server-side using the FastAPI backend.
          </p>
        </div>
      </div>
    </div>
  );
}
