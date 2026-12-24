import type { Metadata } from "next";
import PatientDashboardClient from "@/components/dashboard/PatientDashboardClient";

export const metadata: Metadata = {
  title: "Patient Dashboard",
  description:
    "Manage appointments, previous reports, lab results, hospital inbox, medical records, and Emergency SOS.",
};

export default function PatientDashboardPage() {
  return <PatientDashboardClient />;
}
