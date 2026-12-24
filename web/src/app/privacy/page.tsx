import Link from "next/link";
import type { Metadata } from "next";
import BrandMark from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Jeevanta handles account data, location permission, and health records.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BrandMark />
          </Link>
          <Link href="/" className="text-sm font-medium text-[#0F4C81] hover:underline">
            Back to Home
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Draft policy for the Jeevanta development build
        </p>
        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-600 sm:p-8">
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Authentication & Account Data
            </h2>
            <p className="mt-2">
              In production, Jeevanta uses Firebase Authentication with server-side
              JWT verification in FastAPI. During local development without Firebase
              credentials configured, account records stay in browser storage using
              salted SHA-256 hashes — plaintext passwords are never stored.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. Location Permission for Emergency SOS
            </h2>
            <p className="mt-2">
              GPS coordinates are requested strictly when a patient activates the
              Emergency SOS workflow so responders and participating hospitals can
              locate the incident. Location sharing is never triggered silently in
              the background.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Medical Reports, Lab Results & Messages
            </h2>
            <p className="mt-2">
              Health documents displayed in this development build are illustrative
              demo records generated locally inside your browser. Production
              deployments must protect health data with encrypted storage, audit
              logs, and role-scoped backend API authorization.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
