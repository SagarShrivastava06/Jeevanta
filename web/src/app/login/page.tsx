import { Suspense } from "react";
import type { Metadata } from "next";
import LoginFormClient from "@/components/LoginFormClient";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Jeevanta patient, hospital, or ambulance portal.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
          Loading sign-in portal...
        </div>
      }
    >
      <LoginFormClient />
    </Suspense>
  );
}
