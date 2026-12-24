"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ambulance,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Siren,
  X,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { useAuth } from "@/components/AuthProvider";
import { demoAmbulanceUnits, roleMetadata } from "@/data/healthcare";
import { getEmergencies, saveEmergencies } from "@/lib/store";
import type { AmbulanceUnit, EmergencyRequest, EmergencyStatus } from "@/types/healthcare";

type AmbulanceTab = "overview" | "dispatches" | "fleet" | "history";

const NAV_ITEMS: Array<{ key: AmbulanceTab; label: string; icon: typeof LayoutDashboard }> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "dispatches", label: "Active Dispatches", icon: Siren },
  { key: "fleet", label: "Fleet Status", icon: Ambulance },
  { key: "history", label: "Dispatch History", icon: ClipboardList },
];

export default function AmbulanceDashboardPage() {
  const router = useRouter();
  const { user, isLoading, signOut } = useAuth();
  const [tab, setTab] = useState<AmbulanceTab>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);
  const [fleet, setFleet] = useState<AmbulanceUnit[]>(demoAmbulanceUnits);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login?role=ambulance");
      return;
    }
    if (user.role !== "ambulance") {
      router.replace(roleMetadata[user.role].dashboardPath);
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setEmergencies(getEmergencies());
    });
    return () => {
      active = false;
    };
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== "ambulance") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading ambulance portal...
      </div>
    );
  }

  const serviceName = user.organizationName ?? user.fullName;
  const activeDispatches = emergencies.filter(
    (e) => e.status !== "Resolved" && e.status !== "Cancelled"
  );
  const completedDispatches = emergencies.filter(
    (e) => e.status === "Resolved" || e.status === "Cancelled"
  );
  const availableUnits = fleet.filter((u) => u.availability === "Available").length;

  const updateDispatch = (id: string, status: EmergencyStatus, detail: string) => {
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

  const setUnitAvailability = (
    unitId: string,
    availability: AmbulanceUnit["availability"]
  ) => {
    setFleet((prev) =>
      prev.map((u) => (u.id === unitId ? { ...u, availability } : u))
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

        <nav aria-label="Ambulance portal navigation" className="flex-1 space-y-0.5 px-3 py-4">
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
                {item.key === "dispatches" && activeDispatches.length > 0 && (
                  <span className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                    {activeDispatches.length}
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
              Ambulance Portal /{" "}
              <span className="font-semibold text-slate-900">{activeLabel}</span>
            </p>
          </div>
          <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">
            {serviceName} · Local preview dispatch
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          {tab === "overview" && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <p className="text-xs font-medium text-red-700">Emergency Responder Console</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {serviceName}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Accept SOS dispatches, review pickup coordinates, and manage fleet
                  availability. Live GPS tracking connects via the FastAPI + PostGIS backend.
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {[
                  { label: "Active Dispatches", value: activeDispatches.length, action: () => setTab("dispatches") },
                  { label: "Available Units (Demo)", value: availableUnits, action: () => setTab("fleet") },
                  { label: "Completed / Closed", value: completedDispatches.length, action: () => setTab("history") },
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

              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Active Queue Snapshot</h2>
                  <button
                    type="button"
                    onClick={() => setTab("dispatches")}
                    className="text-xs font-semibold text-[#0F4C81] hover:underline"
                  >
                    Open queue
                  </button>
                </div>
                {activeDispatches.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No active SOS dispatches in this browser session yet.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100 text-sm">
                    {activeDispatches.map((req) => (
                      <div key={req.id} className="py-3">
                        <p className="font-semibold text-slate-900">
                          {req.emergencyType} — {req.patientName}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                          {req.id} · {req.status} · {req.locationLabel}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {tab === "dispatches" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Active Dispatches</h1>
              <p className="mt-1 text-sm text-slate-600">
                Accept pickup requests and update response status in real time across
                this browser session.
              </p>
              {activeDispatches.length === 0 ? (
                <p className="mt-6 text-sm text-slate-500">
                  All clear — no open SOS dispatches waiting right now.
                </p>
              ) : (
                <div className="mt-5 divide-y divide-slate-100">
                  {activeDispatches.map((req) => (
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
                        <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-slate-600 tabular-nums">
                          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {req.locationLabel}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Destination: {req.hospitalName}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {req.status === "Coordinating Ambulance" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDispatch(
                                req.id,
                                "Ambulance Assigned",
                                `Accepted by responder ${user.fullName}.`
                              )
                            }
                            className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Accept Dispatch
                          </button>
                        )}
                        {req.status === "Ambulance Assigned" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDispatch(
                                req.id,
                                "Hospital Notified",
                                `En route to ${req.hospitalName}.`
                              )
                            }
                            className="rounded-lg bg-[#0F4C81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                          >
                            Notify Hospital
                          </button>
                        )}
                        {req.status === "Hospital Notified" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateDispatch(
                                req.id,
                                "Resolved",
                                "Patient handed off safely at hospital emergency desk."
                              )
                            }
                            className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Mark Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "fleet" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Fleet Unit Status</h1>
              <p className="mt-1 text-sm text-slate-600">
                Toggle unit availability in local preview state.
              </p>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {fleet.map((unit) => (
                  <div key={unit.id} className="rounded-xl border border-slate-200 p-5">
                    <p className="font-mono text-xs font-semibold text-[#0F4C81] tabular-nums">
                      {unit.unitCode}
                    </p>
                    <p className="mt-1 text-base font-semibold text-slate-900">{unit.type}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      {unit.driverName} · {unit.station}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                      {unit.phone}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(["Available", "Dispatched", "Maintenance"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setUnitAvailability(unit.id, st)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                            unit.availability === st
                              ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "history" && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h1 className="text-xl font-bold text-slate-900">Dispatch History</h1>
              {completedDispatches.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No completed or cancelled dispatches recorded yet.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {completedDispatches.map((req) => (
                    <div key={req.id} className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {req.emergencyType} — {req.patientName}
                        </p>
                        <p className="font-mono text-xs text-slate-500 tabular-nums">
                          {req.id} · {req.hospitalName} ·{" "}
                          {new Date(req.updatedAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-slate-700">
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
