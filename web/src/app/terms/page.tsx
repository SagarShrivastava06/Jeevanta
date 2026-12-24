import Link from "next/link";
import type { Metadata } from "next";
import BrandMark from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing use of the Jeevanta healthcare platform preview.",
};

export default function TermsPage() {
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
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Draft terms for the Jeevanta development build
        </p>
        <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-600 sm:p-8">
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              1. Emergency Services Notice
            </h2>
            <p className="mt-2">
              This development preview is not connected to live ambulance dispatch
              or hospital emergency rooms. Always contact your official local
              emergency telephone service in any real medical emergency.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              2. Portal Roles & Proper Use
            </h2>
            <p className="mt-2">
              Users must register under the appropriate role (Patient, Hospital, or
              Ambulance) and provide accurate information. Hospital and ambulance
              accounts in production require institutional verification before
              accessing patient dispatch workflows.
            </p>
          </section>
          <section>
            <h2 className="text-base font-semibold text-slate-900">
              3. Illustrative Scheduling & Reports
            </h2>
            <p className="mt-2">
              Sample hospital schedules, laboratory panels, medical reports, and
              inbox statements shown in this preview are demo placeholders only and
              must not be used for clinical decision-making.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
