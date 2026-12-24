import { Suspense } from "react";
import type { Metadata } from "next";
import RegisterFormClient from "@/components/RegisterFormClient";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Register for a Jeevanta patient, hospital, or ambulance account.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading registration portal...
        </div>
      }
    >
      <RegisterFormClient />
    </Suspense>
  );
}
