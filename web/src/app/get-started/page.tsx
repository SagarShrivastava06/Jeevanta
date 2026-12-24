import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import SafeImage from "@/components/SafeImage";
import { roleMetadata } from "@/data/healthcare";
import type { UserRole } from "@/types/healthcare";

export const metadata: Metadata = {
  title: "Choose Your Portal",
  description:
    "Select your Jeevanta portal: Patient / User, Hospital, or Ambulance responder.",
};

const orderedRoles: UserRole[] = ["patient", "hospital", "ambulance"];

export default function GetStartedPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#0F4C81]">Get Started</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Choose your Jeevanta portal.
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Each portal uses separate role-aware authentication so patients,
            hospitals, and ambulance teams see only the workflows built for them.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {orderedRoles.map((roleKey) => {
            const meta = roleMetadata[roleKey];
            return (
              <article
                key={roleKey}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white md:last:col-span-2 lg:last:col-span-1"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <SafeImage
                    src={meta.imageSrc}
                    alt={meta.imageAlt}
                    className="h-full w-full object-cover"
                    fallbackLabel={meta.title}
                  />
                </div>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <p className="text-xs font-medium text-slate-500">
                    {meta.audience} · Role: {meta.role}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-slate-900">
                    {meta.shortTitle} Login
                  </h2>
                  <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-600">
                    {meta.description}
                  </p>

                  <div className="mt-6 flex flex-col gap-2.5">
                    <Link
                      href={`/login?role=${meta.role}`}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3A63] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C81] focus-visible:ring-offset-2"
                    >
                      {meta.ctaLogin}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {meta.allowPublicSignup && (
                      <Link
                        href={`/register?role=${meta.role}`}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C81] focus-visible:ring-offset-2"
                      >
                        {meta.ctaSignup}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
