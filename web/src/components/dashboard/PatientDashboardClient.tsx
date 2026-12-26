"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CalendarPlus,
  FileText,
  FlaskConical,
  FolderHeart,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Settings,
  Siren,
  User,
  X,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { useAuth } from "@/components/AuthProvider";
import AiAssistantPanel from "@/components/dashboard/AiAssistantPanel";
import EmergencySosPanel from "@/components/dashboard/EmergencySosPanel";
import {
  BookAppointmentView,
  MyAppointmentsView,
} from "@/components/dashboard/PatientAppointmentsSections";
import {
  HospitalMessagesView,
  LabReportsView,
  MedicalRecordsView,
  PreviousReportsView,
} from "@/components/dashboard/PatientRecordsSections";
import { roleMetadata } from "@/data/healthcare";
import {
  ensureSeededPatientData,
  getAllMessages,
  getAppointments,
  getEmergencies,
  getLabReports,
  getMedicalReports,
  getMessages,
  getPersonalRecords,
  saveAllMessages,
  saveAppointments,
  saveEmergencies,
  savePersonalRecords,
} from "@/lib/store";
import type {
  Appointment,
  EmergencyRequest,
  EmergencyStatus,
  HospitalMessage,
  LabReport,
  MedicalReport,
  PersonalRecordEntry,
} from "@/types/healthcare";

type SectionKey =
  | "home"
  | "book"
  | "appointments"
  | "reports"
  | "labs"
  | "messages"
  | "records"
  | "assistant"
  | "sos"
  | "profile"
  | "settings";

const SIDEBAR_ITEMS: Array<{
  key: SectionKey;
  label: string;
  icon: typeof LayoutDashboard;
  urgent?: boolean;
}> = [
  { key: "home", label: "Dashboard", icon: LayoutDashboard },
  { key: "book", label: "Book Appointment", icon: CalendarPlus },
  { key: "appointments", label: "My Appointments", icon: Calendar },
  { key: "reports", label: "Previous Reports", icon: FileText },
  { key: "labs", label: "Lab Reports", icon: FlaskConical },
  { key: "messages", label: "Hospital Messages", icon: Mail },
  { key: "records", label: "Medical Records", icon: FolderHeart },
  { key: "assistant", label: "AI Health Guide", icon: MessageSquareText },
  { key: "sos", label: "Emergency SOS", icon: Siren, urgent: true },
  { key: "profile", label: "My Profile", icon: User },
  { key: "settings", label: "Settings", icon: Settings },
];

export default function PatientDashboardClient() {
  const router = useRouter();
  const { user, isLoading, authMode, signOut, updateProfile } = useAuth();

  const [section, setSection] = useState<SectionKey>("home");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medicalReports, setMedicalReports] = useState<MedicalReport[]>([]);
  const [labReports, setLabReports] = useState<LabReport[]>([]);
  const [messages, setMessages] = useState<HospitalMessage[]>([]);
  const [records, setRecords] = useState<PersonalRecordEntry[]>([]);
  const [emergencies, setEmergencies] = useState<EmergencyRequest[]>([]);

  // Profile form state
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileBlood, setProfileBlood] = useState("O+");
  const [profileDob, setProfileDob] = useState("");
  const [profileAddress, setProfileAddress] = useState("");
  const [profileAllergies, setProfileAllergies] = useState("");
  const [profileContactName, setProfileContactName] = useState("");
  const [profileContactPhone, setProfileContactPhone] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/login?role=patient");
      return;
    }
    if (user.role !== "patient") {
      router.replace(roleMetadata[user.role].dashboardPath);
      return;
    }

    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      ensureSeededPatientData(user.id, user.fullName);
      setAppointments(getAppointments(user.id));
      setMedicalReports(getMedicalReports(user.id));
      setLabReports(getLabReports(user.id));
      setMessages(getMessages(user.id));
      setRecords(getPersonalRecords(user.id));
      setEmergencies(getEmergencies(user.id));

      setProfileName(user.fullName);
      setProfilePhone(user.phone);
      setProfileBlood(user.bloodGroup ?? "O+");
      setProfileDob(user.dateOfBirth ?? "");
      setProfileAddress(user.address ?? "");
      setProfileAllergies(user.allergies ?? "");
      setProfileContactName(user.emergencyContactName ?? "");
      setProfileContactPhone(user.emergencyContactPhone ?? "");
    });
    return () => {
      active = false;
    };
  }, [user, isLoading, router]);

  if (isLoading || !user || user.role !== "patient") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Loading patient dashboard...
      </div>
    );
  }

  const unreadCount = messages.filter((m) => !m.read).length;
  const upcomingAppointments = appointments.filter(
    (a) => a.status === "Pending" || a.status === "Confirmed"
  );
  const activeEmergency = emergencies.find(
    (e) => e.status !== "Resolved" && e.status !== "Cancelled"
  );

  const handleBookAppointment = (apt: Appointment) => {
    const all = getAppointments();
    const nextAll = [apt, ...all];
    saveAppointments(nextAll);
    setAppointments(nextAll.filter((a) => a.patientId === user.id));
  };

  const handleCancelAppointment = (id: string) => {
    const nextAll = getAppointments().map((a) =>
      a.id === id ? { ...a, status: "Cancelled" as const } : a
    );
    saveAppointments(nextAll);
    setAppointments(nextAll.filter((a) => a.patientId === user.id));
  };

  const handleToggleMessageRead = (id: string, read: boolean) => {
    const nextAll = getAllMessages().map((m) =>
      m.id === id ? { ...m, read } : m
    );
    saveAllMessages(nextAll);
    setMessages(nextAll.filter((m) => m.patientId === user.id));
  };

  const handleAddRecord = (entry: PersonalRecordEntry) => {
    const next = [entry, ...records];
    savePersonalRecords(user.id, next);
    setRecords(next);
  };

  const handleDeleteRecord = (id: string) => {
    const next = records.filter((r) => r.id !== id);
    savePersonalRecords(user.id, next);
    setRecords(next);
  };

  const handleCreateEmergency = (req: EmergencyRequest) => {
    const nextAll = [req, ...getEmergencies()];
    saveEmergencies(nextAll);
    setEmergencies(nextAll.filter((e) => e.patientId === user.id));
  };

  const handleUpdateEmergencyStatus = (
    id: string,
    status: EmergencyStatus,
    detail: string
  ) => {
    const now = new Date().toISOString();
    const nextAll = getEmergencies().map((e) =>
      e.id === id
        ? {
            ...e,
            status,
            updatedAt: now,
            timeline: [
              ...e.timeline,
              { label: status, timestamp: now, detail },
            ],
          }
        : e
    );
    saveEmergencies(nextAll);
    setEmergencies(nextAll.filter((e) => e.patientId === user.id));
  };

  const handleSaveProfile = async (e: FormEvent) => {
  e.preventDefault();

  try {
    await updateProfile({
      fullName: profileName.trim() || user.fullName,
      phone: profilePhone.trim(),
      bloodGroup: profileBlood,
      dateOfBirth: profileDob,
      address: profileAddress.trim(),
      allergies: profileAllergies.trim(),
      emergencyContactName: profileContactName.trim(),
      emergencyContactPhone: profileContactPhone.trim(),
    });

    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 3000);
  } catch (error) {
    console.error("Profile update failed:", error);
    window.alert(
      error instanceof Error
        ? error.message
        : "Unable to save profile. Please try again."
    );
  }
};

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  const selectSection = (key: SectionKey) => {
    setSection(key);
    setSidebarOpen(false);
  };

  const activeLabel =
    SIDEBAR_ITEMS.find((i) => i.key === section)?.label ?? "Dashboard";

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <Link href="/" className="shrink-0">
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

        <nav
          aria-label="Patient dashboard navigation"
          className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4"
        >
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => selectSection(item.key)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  item.urgent
                    ? active
                      ? "bg-red-600 text-white"
                      : "text-red-700 hover:bg-red-50"
                    : active
                      ? "bg-sky-50 text-[#0F4C81]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.key === "messages" && unreadCount > 0 && (
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {unreadCount}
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
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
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
              Patient Portal /{" "}
              <span className="font-semibold text-slate-900">{activeLabel}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSosModalOpen(true)}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 sm:text-sm"
          >
            <Siren className="h-4 w-4" aria-hidden="true" />
            Emergency SOS
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {section === "home" && (
            <div className="space-y-8">
              {/* Welcome & Emergency Banner */}
              <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
                <div>
                  <p className="text-xs font-medium text-[#0F4C81]">
                    Welcome back · Patient Account
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Hello, {user.fullName}
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {user.email} · Blood Group:{" "}
                    <span className="font-mono font-semibold text-slate-800">
                      {user.bloodGroup || "Not set"}
                    </span>
                    {authMode === "local-preview" && " · Local preview session"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSosModalOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 sm:w-auto"
                >
                  <Siren className="h-4 w-4" aria-hidden="true" />
                  Trigger Emergency SOS
                </button>
              </div>

              {activeEmergency && (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                      Active Request: {activeEmergency.id} · {activeEmergency.status}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {activeEmergency.emergencyType} — {activeEmergency.hospitalName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection("sos")}
                    className="w-fit rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Track Status
                  </button>
                </div>
              )}

              {/* Summary Metrics */}
              <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  {
                    label: "Upcoming Appointments",
                    value: upcomingAppointments.length,
                    action: () => selectSection("appointments"),
                  },
                  {
                    label: "Medical Reports",
                    value: medicalReports.length,
                    action: () => selectSection("reports"),
                  },
                  {
                    label: "Lab Reports",
                    value: labReports.length,
                    action: () => selectSection("labs"),
                  },
                  {
                    label: "Unread Messages",
                    value: unreadCount,
                    action: () => selectSection("messages"),
                  },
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

              {/* Quick Actions */}
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Quick Actions
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "Book Appointment",
                      hint: "Search hospitals & doctors",
                      icon: CalendarPlus,
                      target: "book" as SectionKey,
                    },
                    {
                      label: "Download Lab PDFs",
                      hint: "Blood, urine & diagnostics",
                      icon: FlaskConical,
                      target: "labs" as SectionKey,
                    },
                    {
                      label: "Hospital Inbox",
                      hint: `${unreadCount} unread message(s)`,
                      icon: Mail,
                      target: "messages" as SectionKey,
                    },
                    {
                      label: "AI Health Guide",
                      hint: "Ask general care questions",
                      icon: MessageSquareText,
                      target: "assistant" as SectionKey,
                    },
                  ].map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() => selectSection(qa.target)}
                        className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#0F4C81]"
                      >
                        <Icon
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            qa.target === "sos" ? "text-red-600" : "text-[#0F4C81]"
                          }`}
                          aria-hidden="true"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-slate-900">
                            {qa.label}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {qa.hint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Activity Split */}
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      Upcoming Appointments
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection("appointments")}
                      className="text-xs font-semibold text-[#0F4C81] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {upcomingAppointments.length === 0 ? (
                      <p className="py-4 text-sm text-slate-500">
                        No upcoming appointments scheduled.
                      </p>
                    ) : (
                      upcomingAppointments.slice(0, 3).map((apt) => (
                        <div key={apt.id} className="py-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-900">
                              {apt.doctorName}
                            </p>
                            <span
                              className={`text-xs font-semibold ${
                                apt.status === "Confirmed"
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {apt.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {apt.hospitalName} ·{" "}
                            <span className="font-mono tabular-nums">
                              {apt.date} {apt.timeSlot}
                            </span>
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold text-slate-900">
                      Recent Reports & Messages
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection("messages")}
                      className="text-xs font-semibold text-[#0F4C81] hover:underline"
                    >
                      Open inbox
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {medicalReports.slice(0, 2).map((rep) => (
                      <div key={rep.id} className="py-3">
                        <p className="text-sm font-medium text-slate-900">
                          {rep.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Medical Report ·{" "}
                          <span className="font-mono tabular-nums">{rep.reportDate}</span>
                        </p>
                      </div>
                    ))}
                    {labReports.slice(0, 1).map((lab) => (
                      <div key={lab.id} className="py-3">
                        <p className="text-sm font-medium text-slate-900">
                          {lab.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Lab Report ({lab.testType}) ·{" "}
                          <span className="font-mono tabular-nums">{lab.uploadDate}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {section === "book" && (
            <BookAppointmentView
              user={user}
              onBookAppointment={handleBookAppointment}
              onGoToMyAppointments={() => selectSection("appointments")}
            />
          )}

          {section === "appointments" && (
            <MyAppointmentsView
              appointments={appointments}
              onCancelAppointment={handleCancelAppointment}
              onStartBooking={() => selectSection("book")}
            />
          )}

          {section === "reports" && (
            <PreviousReportsView user={user} reports={medicalReports} />
          )}

          {section === "labs" && (
            <LabReportsView user={user} labs={labReports} />
          )}

          {section === "messages" && (
            <HospitalMessagesView
              user={user}
              messages={messages}
              onToggleRead={handleToggleMessageRead}
            />
          )}

          {section === "records" && (
            <MedicalRecordsView
              user={user}
              records={records}
              onAddRecord={handleAddRecord}
              onDeleteRecord={handleDeleteRecord}
            />
          )}

          {section === "assistant" && (
            <AiAssistantPanel
              user={user}
              onOpenSos={() => setSosModalOpen(true)}
            />
          )}

          {section === "sos" && (
            <EmergencySosPanel
              user={user}
              requests={emergencies}
              onCreateRequest={handleCreateEmergency}
              onUpdateStatus={handleUpdateEmergencyStatus}
            />
          )}

          {section === "profile" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  My Profile
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Maintain personal and emergency contact information.
                </p>
              </div>

              <form
                onSubmit={handleSaveProfile}
                className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-email" className="block text-sm font-medium text-slate-700">
                      Email Address
                    </label>
                    <input
                      id="prof-email"
                      type="email"
                      value={user.email}
                      disabled
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-700">
                      Phone Number
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-blood" className="block text-sm font-medium text-slate-700">
                      Blood Group
                    </label>
                    <select
                      id="prof-blood"
                      value={profileBlood}
                      onChange={(e) => setProfileBlood(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                    >
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                        <option key={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prof-dob" className="block text-sm font-medium text-slate-700">
                      Date of Birth
                    </label>
                    <input
                      id="prof-dob"
                      type="date"
                      value={profileDob}
                      onChange={(e) => setProfileDob(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-allergies" className="block text-sm font-medium text-slate-700">
                      Known Allergies
                    </label>
                    <input
                      id="prof-allergies"
                      type="text"
                      value={profileAllergies}
                      onChange={(e) => setProfileAllergies(e.target.value)}
                      placeholder="e.g. Penicillin"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-addr" className="block text-sm font-medium text-slate-700">
                    Home Address
                  </label>
                  <input
                    id="prof-addr"
                    type="text"
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    placeholder="Street, city, postal code"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="prof-ec-name" className="block text-sm font-medium text-slate-700">
                      Emergency Contact Name
                    </label>
                    <input
                      id="prof-ec-name"
                      type="text"
                      value={profileContactName}
                      onChange={(e) => setProfileContactName(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="prof-ec-phone" className="block text-sm font-medium text-slate-700">
                      Emergency Contact Phone
                    </label>
                    <input
                      id="prof-ec-phone"
                      type="tel"
                      value={profileContactPhone}
                      onChange={(e) => setProfileContactPhone(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs font-medium text-emerald-700">
                    {profileSaved ? "Profile changes saved." : ""}
                  </p>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3A63]"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {section === "settings" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Settings
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Manage inbox notification preferences and view authentication mode.
                </p>
              </div>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
                {(
                  [
                    ["appointments", "Appointment reminders & status updates"],
                    ["labReports", "New diagnostic lab report notices"],
                    ["messages", "Hospital inbox messages and invoices"],
                    ["emergencyAlerts", "Emergency SOS status updates"],
                  ] as const
                ).map(([key, label]) => {
                  const checked = user.notificationPrefs?.[key] ?? true;
                  return (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-4 px-6 py-4 text-sm text-slate-800"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={async (e) => {
  try {
    await updateProfile({
      notificationPrefs: {
        appointments: user.notificationPrefs?.appointments ?? true,
        labReports: user.notificationPrefs?.labReports ?? true,
        messages: user.notificationPrefs?.messages ?? true,
        emergencyAlerts:
          user.notificationPrefs?.emergencyAlerts ?? true,
        [key]: e.target.checked,
      },
    });
  } catch (error) {
    console.error("Notification preference update failed:", error);
    window.alert(
      error instanceof Error
        ? error.message
        : "Unable to update notification settings."
    );
  }
}}
                        className="h-4 w-4 rounded border-slate-300 text-[#0F4C81]"
                      />
                    </label>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                <h2 className="font-semibold text-slate-900">Session & Security</h2>
                <p className="mt-1.5">
                  Authentication mode:{" "}
                  <strong className="text-slate-900">
                    {authMode === "firebase"
                      ? "Firebase Authentication"
                      : "Local Preview (Salted SHA-256)"}
                  </strong>
                </p>
                <p className="mt-1">
                  To enable production Firebase Auth, add your{" "}
                  <code className="font-mono text-xs">NEXT_PUBLIC_FIREBASE_*</code>{" "}
                  variables in <code className="font-mono text-xs">.env.local</code>{" "}
                  and verify ID tokens server-side in FastAPI.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Persistent Quick SOS Modal */}
      {sosModalOpen && (
        <EmergencySosPanel
          user={user}
          requests={emergencies}
          onCreateRequest={handleCreateEmergency}
          onUpdateStatus={handleUpdateEmergencyStatus}
          compactModal
          onCloseModal={() => setSosModalOpen(false)}
        />
      )}
    </div>
  );
}
