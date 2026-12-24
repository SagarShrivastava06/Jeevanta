"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Calendar, CheckCircle2, MapPin, Search, Stethoscope } from "lucide-react";
import { demoHospitals } from "@/data/healthcare";
import type { Appointment, AppointmentStatus, UserProfile } from "@/types/healthcare";

function createAppointmentId(): string {
  return `apt-${Date.now().toString(36).toUpperCase()}`;
}

interface BookAppointmentViewProps {
  user: UserProfile;
  onBookAppointment: (apt: Appointment) => void;
  onGoToMyAppointments: () => void;
}

export function BookAppointmentView({
  user,
  onBookAppointment,
  onGoToMyAppointments,
}: BookAppointmentViewProps) {
  const [search, setSearch] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState(demoHospitals[0].id);
  const [selectedDepartment, setSelectedDepartment] = useState(
    demoHospitals[0].departments[0]
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState(
    demoHospitals[0].doctors[0].id
  );
  const [date, setDate] = useState("2027-01-20");
  const [timeSlot, setTimeSlot] = useState(
    demoHospitals[0].doctors[0].availableSlots[0]
  );
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [createdApt, setCreatedApt] = useState<Appointment | null>(null);

  const filteredHospitals = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return demoHospitals;
    return demoHospitals.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.departments.some((d) => d.toLowerCase().includes(q))
    );
  }, [search]);

  const hospital =
    demoHospitals.find((h) => h.id === selectedHospitalId) ?? demoHospitals[0];

  const doctorsInDept = hospital.doctors.filter(
    (d) => d.department === selectedDepartment
  );
  const doctorOptions = doctorsInDept.length > 0 ? doctorsInDept : hospital.doctors;
  const selectedDoctor =
    doctorOptions.find((d) => d.id === selectedDoctorId) ?? doctorOptions[0];

  const handleSelectHospital = (id: string) => {
    setSelectedHospitalId(id);
    const nextHospital = demoHospitals.find((h) => h.id === id) ?? demoHospitals[0];
    setSelectedDepartment(nextHospital.departments[0]);
    setSelectedDoctorId(nextHospital.doctors[0].id);
    setTimeSlot(nextHospital.doctors[0].availableSlots[0]);
    setCreatedApt(null);
  };

  const handleSelectDepartment = (dept: string) => {
    setSelectedDepartment(dept);
    const match =
      hospital.doctors.find((d) => d.department === dept) ?? hospital.doctors[0];
    setSelectedDoctorId(match.id);
    setTimeSlot(match.availableSlots[0]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!date) {
      setError("Please select a preferred appointment date.");
      return;
    }
    if (!timeSlot) {
      setError("Please select an available time slot.");
      return;
    }
    if (reason.trim().length < 4) {
      setError("Please briefly describe the reason for your visit.");
      return;
    }

    const apt: Appointment = {
      id: createAppointmentId(),
      patientId: user.id,
      patientName: user.fullName,
      hospitalId: hospital.id,
      hospitalName: hospital.name,
      department: selectedDepartment,
      doctorId: selectedDoctor.id,
      doctorName: selectedDoctor.name,
      date,
      timeSlot,
      reason: reason.trim(),
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    onBookAppointment(apt);
    setCreatedApt(apt);
    setReason("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Book Appointment
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Search hospitals, review departments and specialists, and submit an
          appointment request. Demo directory only — live availability requires
          FastAPI backend sync.
        </p>
      </div>

      {createdApt && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Appointment request submitted ({createdApt.status})
              </p>
              <p className="mt-0.5 text-xs text-slate-700">
                {createdApt.doctorName} · {createdApt.hospitalName} ·{" "}
                <span className="font-mono tabular-nums">
                  {createdApt.date} at {createdApt.timeSlot}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToMyAppointments}
            className="whitespace-nowrap rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
          >
            View My Appointments
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Step 1-2: Hospital search & list */}
        <div className="space-y-4 lg:col-span-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hospital, city, or department..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
            />
          </div>

          <div className="space-y-3">
            {filteredHospitals.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
                No hospitals matched &ldquo;{search}&rdquo;.
              </div>
            ) : (
              filteredHospitals.map((h) => {
                const selected = h.id === hospital.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleSelectHospital(h.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? "border-[#0F4C81] bg-sky-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">{h.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {h.address}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {h.departments.join(" · ")}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Step 3-6: Profile, Department, Doctor, Slot & Submit */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7"
        >
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-medium text-[#0F4C81]">Selected Hospital</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{hospital.name}</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">
              {hospital.description}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {hospital.phone} · {hospital.bedSummary}
            </p>
          </div>

          {/* Department */}
          <div>
            <p className="text-sm font-medium text-slate-700">1. Select Department</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {hospital.departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => handleSelectDepartment(dept)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedDepartment === dept
                      ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          {/* Doctor */}
          <div>
            <p className="text-sm font-medium text-slate-700">2. Select Doctor</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {doctorOptions.map((doc) => {
                const active = selectedDoctor.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setSelectedDoctorId(doc.id);
                      setTimeSlot(doc.availableSlots[0]);
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors ${
                      active
                        ? "border-[#0F4C81] bg-sky-50/50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Stethoscope className="h-4 w-4 text-[#0F4C81]" aria-hidden="true" />
                      {doc.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {doc.specialty} · {doc.qualifications}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {doc.experienceYears} yrs exp · {doc.consultationFee}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="apt-date" className="block text-sm font-medium text-slate-700">
                3. Preferred Date
              </label>
              <input
                id="apt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
                required
              />
            </div>

            <div>
              <p className="text-sm font-medium text-slate-700">4. Sample Time Slot</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {selectedDoctor.availableSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`rounded-lg border px-2.5 py-2 font-mono text-xs tabular-nums transition-colors ${
                      timeSlot === slot
                        ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="apt-reason" className="block text-sm font-medium text-slate-700">
              5. Reason for Visit
            </label>
            <textarea
              id="apt-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe symptoms, follow-up purpose, or checkup type..."
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/20"
              required
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Request starts as <strong className="text-slate-700">Pending</strong> until confirmed by the hospital.
            </p>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3A63]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MyAppointmentsViewProps {
  appointments: Appointment[];
  onCancelAppointment: (id: string) => void;
  onStartBooking: () => void;
}

const FILTERS: Array<"All" | AppointmentStatus> = [
  "All",
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
];

function statusTextStyle(status: AppointmentStatus): string {
  switch (status) {
    case "Confirmed":
      return "text-emerald-700";
    case "Pending":
      return "text-amber-700";
    case "Completed":
      return "text-slate-700";
    case "Cancelled":
      return "text-red-700";
  }
}

export function MyAppointmentsView({
  appointments,
  onCancelAppointment,
  onStartBooking,
}: MyAppointmentsViewProps) {
  const [filter, setFilter] = useState<"All" | AppointmentStatus>("All");

  const visible =
    filter === "All"
      ? appointments
      : appointments.filter((a) => a.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review booking status across participating hospitals.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartBooking}
          className="w-fit whitespace-nowrap rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3A63]"
        >
          Book New Appointment
        </button>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === f
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {visible.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-800">
              No appointments found under &ldquo;{filter}&rdquo;.
            </p>
            <button
              type="button"
              onClick={onStartBooking}
              className="mt-3 text-sm font-semibold text-[#0F4C81] hover:underline"
            >
              Schedule your next visit
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">Hospital & Doctor</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{apt.doctorName}</p>
                      <p className="text-xs text-slate-500">{apt.hospitalName}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{apt.department}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                      {apt.date} · {apt.timeSlot}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs font-semibold ${statusTextStyle(apt.status)}`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {apt.status === "Pending" || apt.status === "Confirmed" ? (
                        <button
                          type="button"
                          onClick={() => onCancelAppointment(apt.id)}
                          className="text-xs font-semibold text-red-700 hover:underline"
                        >
                          Cancel
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
