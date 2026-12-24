"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  Calendar,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  Minus,
  Plus,
  Siren,
  Stethoscope,
  X,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { useAuth } from "@/components/AuthProvider";
import { demoHospitals, roleMetadata } from "@/data/healthcare";
import {
  getAppointments,
  getEmergencies,
  saveAppointments,
  saveEmergencies,
} from "@/lib/store";
import type { Appointment, EmergencyRequest } from "@/types/healthcare";

type HospitalTab =
  | "overview"
  | "emergencies"
  | "appointments"
  | "beds"
  | "blood"
  | "doctors";

const NAV_ITEMS: Array<{ key: HospitalTab; label: string; icon: typeof LayoutDashboard }> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "emergencies", label: "Emergency Intake", icon: Siren },
  { key: "appointments", label: "Appointments", icon: Calendar },
  { key: "beds", label: "Departments & Beds", icon: BedDouble },
  { key: "blood", label: "Blood Bank", icon: Droplets },
  { key: "doctors", label: "Doctor Roster", icon: Stethoscope },
];

const INITIAL_BEDS = [
  { dept: "Emergency & Trauma", total: 24, available: 8 },
  { dept: "ICU / Critical Care", total: 16, available: 4 },
  { dept: "Cardiology Ward", total: 28, available: 11 },
  { dept: "General Medicine", total: 45, available: 19 },
];

const INITIAL_BLOOD = [
  { group: "A+", units: 18 },
  { group: "A-", units: 6 },
  { group: "B+", units: 22 },
  { group: "B-", units: 4 },
  { group: "AB+", units: 10 },
  { group: "AB-", units: 3 },
  { group: "O+", units: 24 },
  { group: "O-", units: 5 },
];

function bloodStatusLabel(units: number): { text: string; className: string } {
  if (units <= 4) return { text: "Low Stock", className: "text-red-700" };
  if (units <= 9) return { text: "Moderate", className: "text-amber-700" };
  return { text: "Adequate", className: "text-emerald-700" };
}

export default function HospitalDashboardPage() {
  const router = useRouter();
  const { user, isLoading, signOut } = useAuth();
  const [tab, setTab] = useState<HospitalTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);
  const [beds, setBeds] = useState(INITIAL_BEDS);
  const [bloodStock, setBloodStock] = useState(INITIAL_BLOOD);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login?role=hospital");
      return;
    }
    if (user.role !== "hospital") {
      router.replace(roleMetadata[user.role].dashboardPath);
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setAppointments(getAppointments());
      setEmergencies(getEmergencies());
    });
    return () => {
      active = false;
    };
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== "hospital") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading hospital portal...
      </div>
    );
  }

  const facilityName = user.organizationName ?? user.fullName;
  const pendingAppointments = appointments.filter((a) => a.status === "Pending");
  const activeEmergencies = emergencies.filter(
    (e) => e.status !== "Resolved" && e.status !== "Cancelled"
  );
  const totalAvailableBeds = beds.reduce((sum, b) => sum + b.available, 0);

  const updateAppointmentStatus = (id: string, status: Appointment["status"]) => {
    const next = getAppointments().map((a) => (a.id === id ? { ...a, status } : a));
    saveAppointments(next);
    setAppointments(next);
  };

  const updateEmergency = (
    id: string,
    status: EmergencyRequest["status"],
    detail: string
  ) => {
    const now = new Date().toISOString();
    const next = getEmergencies().map((e) =>
      e.id === id
        ? {
            ...e,
            status,
            updatedAt: now,
            timeline: [...e.timeline, { label: status, timestamp: now, detail }],
          }
        : e
    );
    saveEmergencies(next);
    setEmergencies(next);
  };

  const adjustBed = (dept: string, delta: number) => {
    setBeds((prev) =>
      prev.map((row) =>
        row.dept === dept
          ? {
              ...row,
              available: Math.max(0, Math.min(row.total, row.available + delta)),
            }
          : row
      )
    );
  };

  const adjustBlood = (group: string, delta: number) => {
    setBloodStock((prev) =>
      prev.map((row) =>
        row.group === group ? { ...row, units: Math.max(0, row.units + delta) } : row
      )
    );
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  const activeLabel = NAV_ITEMS.find((i) => i.key === tab)?.label ?? "Overview";

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Link href="/">
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Hospital portal navigation" className="flex-1 space-y-0.5 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-sky-50 text-[#0F4C81]"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.key === "emergencies" && activeEmergencies.length > 0 && (
                  <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                    {activeEmergencies.length}
                  </span>
                )}
                {item.key === "appointments" && pendingAppointments.length > 0 && (
                  <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                    {pendingAppointments.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <p className="truncate text-sm text-slate-500">
              Hospital Portal /{" "}
              <span className="font-semibold text-slate-900">{activeLabel}</span>
            </p>
          </div>
          <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
            {facilityName} · Local preview state
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          {tab === "overview" && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-medium text-[#0F4C81]">Hospital Operations Console</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {facilityName}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Manage incoming SOS notifications, confirm patient appointments, and
                  maintain sample bed and blood bank inventory. Connect FastAPI +
                  PostgreSQL/PostGIS for multi-user hospital sync.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: "Active SOS Alerts", value: activeEmergencies.length, action: () => setTab("emergencies") },
                  { label: "Pending Appointments", value: pendingAppointments.length, action: () => setTab("appointments") },
                  { label: "Available Beds (Demo)", value: totalAvailableBeds, action: () => setTab("beds") },
                  { label: "Low Blood Groups", value: bloodStock.filter((b) => b.units <= 4).length, action: () => setTab("blood") },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={stat.action}
                    className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
                  >
                    <dt className="order-2 mt-1.5 text-xs font-medium text-slate-600">
                      {stat.label}
                    </dt>
                    <dd className="order-1 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                      {stat.value}
                    </dd>
                  </button>
                ))}
              </dl>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">Recent SOS Intake</h2>
                    <button
                      type="button"
                      onClick={() => setTab("emergencies")}
                      className="text-xs font-semibold text-[#0F4C81] hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100 text-sm">
                    {emergencies.length === 0 ? (
                      <p className="py-4 text-slate-500">No SOS alerts in this session yet.</p>
                    ) : (
                      emergencies.slice(0, 3).map((req) => (
                        <div key={req.id} className="py-3">
                          <p className="font-medium text-slate-900">
                            {req.emergencyType} — {req.patientName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            <span className="font-mono tabular-nums">{req.id}</span> · {req.status}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">Pending Appointments</h2>
                    <button
                      type="button"
                      onClick={() => setTab("appointments")}
                      className="text-xs font-semibold text-[#0F4C81] hover:underline"
                    >
                      View queue
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100 text-sm">
                    {pendingAppointments.length === 0 ? (
                      <p className="py-4 text-slate-500">No pending requests awaiting confirmation.</p>
                    ) : (
                      pendingAppointments.slice(0, 3).map((apt) => (
                        <div key={apt.id} className="py-3">
                          <p className="font-medium text-slate-900">
                            {apt.patientName} · {apt.doctorName}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                            {apt.date} {apt.timeSlot}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </>
          )}

          {tab === "emergencies" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Emergency SOS Intake</h1>
              <p className="mt-1 text-sm text-slate-600">
                Shared session intake linked with the Patient and Ambulance portals.
              </p>
              {emergencies.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  No emergency requests have been triggered in this browser session.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {emergencies.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                          {req.id} · {req.status}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {req.emergencyType} — {req.patientName} ({req.patientPhone})
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {req.locationLabel} · Target: {req.hospitalName}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {req.status !== "Hospital Notified" &&
                          req.status !== "Resolved" &&
                          req.status !== "Cancelled" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateEmergency(
                                  req.id,
                                  "Hospital Notified",
                                  `Emergency bay alerted by ${facilityName}.`
                                )
                              }
                              className="rounded-lg bg-[#0F4C81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                            >
                              Acknowledge Arrival
                            </button>
                          )}
                        {req.status === "Hospital Notified" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateEmergency(
                                req.id,
                                "Resolved",
                                `Patient admitted and stabilized at ${facilityName}.`
                              )
                            }
                            className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Mark Admitted
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "appointments" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Appointment Queue</h1>
              <p className="mt-1 text-sm text-slate-600">
                Confirm, complete, or decline patient appointment requests.
              </p>
              {appointments.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">No appointment requests yet.</p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="py-2.5 pr-4">Patient</th>
                        <th className="py-2.5 pr-4">Doctor & Dept</th>
                        <th className="py-2.5 pr-4">Date & Time</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {appointments.map((apt) => (
                        <tr key={apt.id}>
                          <td className="py-3 pr-4 font-medium text-slate-900">
                            {apt.patientName}
                          </td>
                          <td className="py-3 pr-4 text-slate-600">
                            {apt.doctorName} · {apt.department}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-slate-600 tabular-nums">
                            {apt.date} {apt.timeSlot}
                          </td>
                          <td className="py-3 pr-4 text-xs font-semibold text-slate-800">
                            {apt.status}
                          </td>
                          <td className="py-3 text-right">
                            {apt.status === "Pending" && (
                              <div className="inline-flex gap-3">
                                <button
                                  type="button"
                                  onClick={() => updateAppointmentStatus(apt.id, "Confirmed")}
                                  className="text-xs font-semibold text-emerald-700 hover:underline"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateAppointmentStatus(apt.id, "Cancelled")}
                                  className="text-xs font-semibold text-red-700 hover:underline"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                            {apt.status === "Confirmed" && (
                              <button
                                type="button"
                                onClick={() => updateAppointmentStatus(apt.id, "Completed")}
                                className="text-xs font-semibold text-[#0F4C81] hover:underline"
                              >
                                Mark Completed
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {tab === "beds" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Departments & Bed Availability</h1>
              <p className="mt-1 text-sm text-slate-600">
                Illustrative local preview controls — live hospital capacity requires
                FastAPI + PostgreSQL sync.
              </p>
              <div className="mt-5 divide-y divide-slate-100">
                {beds.map((row) => (
                  <div
                    key={row.dept}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{row.dept}</p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {row.available} available of {row.total} total beds
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustBed(row.dept, -1)}
                        aria-label={`Decrease available beds in ${row.dept}`}
                        className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                        {row.available}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustBed(row.dept, 1)}
                        aria-label={`Increase available beds in ${row.dept}`}
                        className="rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "blood" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Blood Bank Inventory</h1>
              <p className="mt-1 text-sm text-slate-600">
                Illustrative unit tracker (demo preview — not verified live inventory).
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {bloodStock.map((row) => {
                  const status = bloodStatusLabel(row.units);
                  return (
                    <div key={row.group} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg font-bold text-slate-900">
                          {row.group}
                        </span>
                        <span className={`text-xs font-semibold ${status.className}`}>
                          {status.text}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {row.units}{" "}
                        <span className="font-sans text-xs font-normal text-slate-500">
                          units
                        </span>
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => adjustBlood(row.group, -1)}
                          aria-label={`Remove one ${row.group} unit`}
                          className="flex-1 rounded-lg border border-slate-300 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustBlood(row.group, 1)}
                          aria-label={`Add one ${row.group} unit`}
                          className="flex-1 rounded-lg bg-[#0F4C81] py-1.5 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {tab === "doctors" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Network Doctor Roster</h1>
              <p className="mt-1 text-sm text-slate-600">
                Sample specialist directory across participating Jeevanta hospitals.
              </p>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {demoHospitals.flatMap((h) =>
                  h.doctors.map((d) => (
                    <div key={d.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="font-semibold text-slate-900">{d.name}</p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {d.specialty} · {d.qualifications}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {h.name} · {d.experienceYears} yrs experience
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
