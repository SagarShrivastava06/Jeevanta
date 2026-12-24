"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Eye, EyeOff, Info, Loader2 } from "lucide-react";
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

function evaluatePassword(pw: string) {
  const checks = [
    { label: "At least 8 characters", pass: pw.length >= 8 },
    { label: "One uppercase letter", pass: /[A-Z]/.test(pw) },
    { label: "One lowercase letter", pass: /[a-z]/.test(pw) },
    { label: "One number", pass: /\d/.test(pw) },
  ];
  const score = checks.filter((c) => c.pass).length;
  return { checks, score };
}

export default function RegisterFormClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { signUp, authMode } = useAuth();

  const role = parseRole(searchParams.get("role"));
  const meta = roleMetadata[role];

  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const strength = useMemo(() => evaluatePassword(password), [password]);
  const strengthLabel =
    strength.score <= 1
      ? "Weak"
      : strength.score === 2
        ? "Fair"
        : strength.score === 3
          ? "Good"
          : "Strong";
  const strengthBarClass =
    strength.score <= 1
      ? "bg-red-600"
      : strength.score === 2
        ? "bg-amber-500"
        : strength.score === 3
          ? "bg-sky-600"
          : "bg-emerald-600";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (role !== "patient" && organizationName.trim().length < 2) {
      setError(
        role === "hospital"
          ? "Please enter your hospital or facility name."
          : "Please enter your ambulance service or unit name."
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    const digitsOnly = phone.replace(/[^\d]/g, "");
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      setError("Please enter a valid phone number (7–15 digits).");
      return;
    }
    if (strength.score < 4) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, and a number."
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!consent) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const profile = await signUp({
        fullName,
        email,
        phone,
        password,
        role,
        organizationName: role !== "patient" ? organizationName : undefined,
      });
      router.push(roleMetadata[profile.role].dashboardPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800 lg:grid lg:grid-cols-12">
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

        <div className="mx-auto my-8 w-full max-w-md">
          <div className="mb-6 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(["patient", "hospital", "ambulance"] as UserRole[]).map((r) => (
              <Link
                key={r}
                href={`/register?role=${r}`}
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
            {meta.ctaSignup}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Register for the {meta.title.toLowerCase()} with validated credentials.
          </p>

          {authMode === "local-preview" && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F4C81]" aria-hidden="true" />
              <span>
                Local preview mode — passwords are hashed with salted SHA-256 and
                never stored in plaintext. Connect Firebase Auth in{" "}
                <code className="font-mono">.env.local</code> for production.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                required
              />
            </div>

            {role !== "patient" && (
              <div>
                <label htmlFor="reg-org" className="block text-sm font-medium text-slate-700">
                  {role === "hospital" ? "Hospital / Facility Name" : "Ambulance Service / Unit Name"}
                </label>
                <input
                  id="reg-org"
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder={role === "hospital" ? "Meridian Heart Center" : "Rapid Care EMS Unit 104"}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="reg-email"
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
                <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700">
                  Phone Number
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 234 5678"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Password strength</span>
                    <span className="font-semibold text-slate-800">{strengthLabel}</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full transition-colors ${
                          idx < strength.score ? strengthBarClass : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
                    {strength.checks.map((c) => (
                      <li key={c.label} className="flex items-center gap-1.5">
                        <Check
                          className={`h-3.5 w-3.5 ${
                            c.pass ? "text-emerald-700" : "text-slate-300"
                          }`}
                          aria-hidden="true"
                        />
                        <span className={c.pass ? "text-slate-800" : "text-slate-500"}>
                          {c.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700">
                Confirm Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-confirm"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-1 text-xs leading-5 text-slate-600">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F4C81] focus:ring-[#0F4C81]"
              />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="font-medium text-[#0F4C81] hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-medium text-[#0F4C81] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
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
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              href={`/login?role=${role}`}
              className="font-semibold text-[#0F4C81] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>

        <div className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          Role-scoped registration: {role}
        </div>
      </div>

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
            Healthcare organized around the people who depend on it.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-200">
            Manage appointments, structured reports, lab diagnostics, hospital
            messages, and emergency coordination from one unified account.
          </p>
        </div>
      </div>
    </div>
  );
}
