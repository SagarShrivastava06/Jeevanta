"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Ambulance,
  CheckCircle2,
  Clock,
  Hospital as HospitalIcon,
  MapPin,
  PhoneCall,
  Siren,
  X,
} from "lucide-react";
import { demoAmbulanceUnits, demoHospitals } from "@/data/healthcare";
import type { EmergencyRequest, EmergencyStatus, UserProfile } from "@/types/healthcare";

const EMERGENCY_TYPES = [
  "Cardiac / Chest Pain",
  "Accident / Trauma",
  "Breathing Difficulty",
  "Severe Bleeding",
  "Neurological / Stroke Signs",
  "Other Medical Emergency",
];

const STATUS_STEPS: EmergencyStatus[] = [
  "Initiated",
  "Coordinating Ambulance",
  "Ambulance Assigned",
  "Hospital Notified",
  "Resolved",
];

interface EmergencySosPanelProps {
  user: UserProfile;
  requests: EmergencyRequest[];
  onCreateRequest: (req: EmergencyRequest) => void;
  onUpdateStatus: (id: string, status: EmergencyStatus, detail: string) => void;
  compactModal?: boolean;
  onCloseModal?: () => void;
}

export default function EmergencySosPanel({
  user,
  requests,
  onCreateRequest,
  onUpdateStatus,
  compactModal = false,
  onCloseModal,
}: EmergencySosPanelProps) {
  const [phase, setPhase] = useState<"idle" | "countdown" | "locating" | "submitted">("idle");
  const [countdown, setCountdown] = useState(5);
  const [emergencyType, setEmergencyType] = useState(EMERGENCY_TYPES[0]);
  const [hospitalId, setHospitalId] = useState(demoHospitals[0].id);
  const [notes, setNotes] = useState("");
  const [locationMessage, setLocationMessage] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);

  const activeRequest =
    requests.find((r) => r.id === activeRequestId) ??
    requests.find((r) => r.status !== "Resolved" && r.status !== "Cancelled") ??
    null;

  const captureLocation = useCallback((): Promise<{
    lat: number | null;
    lng: number | null;
    label: string;
  }> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("geolocation" in navigator)) {
        resolve({
          lat: null,
          lng: null,
          label: "Geolocation unavailable in this browser — share landmark verbally",
        });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = Number(position.coords.latitude.toFixed(5));
          const lng = Number(position.coords.longitude.toFixed(5));
          setCoords({ lat, lng });
          resolve({
            lat,
            lng,
            label: `${lat}, ${lng} (±${Math.round(position.coords.accuracy)}m)`,
          });
        },
        (err) => {
          const reason =
            err.code === err.PERMISSION_DENIED
              ? "Location permission denied — coordinate manually with responder"
              : "Unable to read GPS signal — provide nearest landmark";
          setLocationMessage(reason);
          resolve({ lat: null, lng: null, label: reason });
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
      );
    });
  }, []);

  const finalizeEmergencyRequest = useCallback(async () => {
    setPhase("locating");
    const loc = await captureLocation();
    const selectedHospital =
      demoHospitals.find((h) => h.id === hospitalId) ?? demoHospitals[0];
    const assignedUnit =
      demoAmbulanceUnits.find((u) => u.availability === "Available") ??
      demoAmbulanceUnits[0];
    const now = new Date().toISOString();
    const id = `SOS-${Date.now().toString(36).toUpperCase()}`;

    const request: EmergencyRequest = {
      id,
      patientId: user.id,
      patientName: user.fullName,
      patientPhone: user.phone || "Not provided",
      emergencyType,
      notes: notes.trim() || "Immediate emergency assistance requested.",
      latitude: loc.lat,
      longitude: loc.lng,
      locationLabel: loc.label,
      hospitalId: selectedHospital.id,
      hospitalName: selectedHospital.name,
      assignedAmbulanceId: assignedUnit.id,
      assignedAmbulanceUnit: `${assignedUnit.unitCode} (${assignedUnit.type})`,
      status: "Coordinating Ambulance",
      createdAt: now,
      updatedAt: now,
      timeline: [
        {
          label: "Initiated",
          timestamp: now,
          detail: `Emergency SOS confirmed for ${emergencyType}.`,
        },
        {
          label: "Location Captured",
          timestamp: now,
          detail: loc.label,
        },
        {
          label: "Coordinating Ambulance",
          timestamp: now,
          detail: `Queued for local preview dispatch (FastAPI backend not connected). Candidate unit: ${assignedUnit.unitCode}.`,
        },
      ],
    };

    onCreateRequest(request);
    setActiveRequestId(request.id);
    setPhase("submitted");
    setNotes("");
  }, [captureLocation, emergencyType, hospitalId, notes, onCreateRequest, user.fullName, user.id, user.phone]);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      queueMicrotask(() => {
        void finalizeEmergencyRequest();
      });
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, countdown, finalizeEmergencyRequest]);

  const startCountdown = () => {
    setLocationMessage("");
    setCountdown(5);
    setPhase("countdown");
  };

  const cancelCountdown = () => {
    setPhase("idle");
    setCountdown(5);
  };

  const advanceStatus = (req: EmergencyRequest) => {
    if (req.status === "Coordinating Ambulance") {
      onUpdateStatus(
        req.id,
        "Ambulance Assigned",
        `Unit ${req.assignedAmbulanceUnit ?? "JV-ALS-104"} acknowledged pickup in preview workflow.`
      );
    } else if (req.status === "Ambulance Assigned") {
      onUpdateStatus(
        req.id,
        "Hospital Notified",
        `${req.hospitalName} emergency desk notified with patient summary.`
      );
    } else if (req.status === "Hospital Notified") {
      onUpdateStatus(
        req.id,
        "Resolved",
        "Emergency response marked resolved by patient / coordinator."
      );
    }
  };

  const content = (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-red-700">
            Emergency SOS · Priority Assistance
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Emergency Coordination Center
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-600">
            Development preview workflow: this interface captures browser GPS
            coordinates and records a local SOS request. Always call your local
            emergency helpline first in life-threatening situations.
          </p>
        </div>
        {compactModal && onCloseModal && (
          <button
            type="button"
            onClick={onCloseModal}
            aria-label="Close emergency dialog"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Warning banner */}
      <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
        <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
        <span>
          Real ambulance dispatch is not active until the FastAPI + PostGIS backend
          is connected. Live local status updates are shared with the Hospital and
          Ambulance portals in this browser session.
        </span>
      </div>

      {/* Countdown Overlay Panel */}
      {phase === "countdown" && (
        <div
          role="alertdialog"
          aria-labelledby="sos-countdown-title"
          className="rounded-2xl border border-red-300 bg-white p-8 text-center"
        >
          <Siren className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
          <h3
            id="sos-countdown-title"
            className="mt-3 text-xl font-bold text-slate-900"
          >
            Confirming Emergency SOS
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Sending location request and creating an emergency dispatch in:
          </p>
          <p className="mt-4 font-mono text-6xl font-bold text-red-600 tabular-nums">
            {countdown}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={cancelCountdown}
              className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Cancel SOS
            </button>
            <button
              type="button"
              onClick={() => void finalizeEmergencyRequest()}
              className="rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Activate Now
            </button>
          </div>
        </div>
      )}

      {phase === "locating" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <MapPin className="mx-auto h-8 w-8 text-[#0F4C81]" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-semibold text-slate-900">
            Requesting location & creating SOS record...
          </h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Please allow location access in your browser prompt if available.
          </p>
        </div>
      )}

      {/* Active Request Status */}
      {activeRequest && phase !== "countdown" && phase !== "locating" && (
        <div className="rounded-2xl border border-red-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
            <div>
              <p className="font-mono text-xs font-semibold text-red-700 tabular-nums">
                {activeRequest.id} · {activeRequest.status}
              </p>
              <h3 className="mt-1 text-lg font-bold text-slate-900">
                {activeRequest.emergencyType}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Created {new Date(activeRequest.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeRequest.status !== "Resolved" &&
                activeRequest.status !== "Cancelled" && (
                  <>
                    <button
                      type="button"
                      onClick={() => advanceStatus(activeRequest)}
                      className="rounded-lg bg-[#0F4C81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                    >
                      Advance Preview Status
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStatus(
                          activeRequest.id,
                          "Cancelled",
                          "Emergency request cancelled by patient."
                        )
                      }
                      className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel Request
                    </button>
                  </>
                )}
            </div>
          </div>

          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                Location
              </dt>
              <dd className="mt-1 font-mono text-xs text-slate-800 tabular-nums">
                {activeRequest.locationLabel}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Ambulance className="h-3.5 w-3.5" aria-hidden="true" />
                Ambulance Unit
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {activeRequest.assignedAmbulanceUnit ?? "Pending assignment"}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <HospitalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Hospital Notified
              </dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">
                {activeRequest.hospitalName}
              </dd>
            </div>
          </dl>

          {/* Status progression */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STATUS_STEPS.map((step, idx) => {
              const currentIdx = STATUS_STEPS.indexOf(activeRequest.status);
              const done = currentIdx >= idx && activeRequest.status !== "Cancelled";
              return (
                <div
                  key={step}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    done
                      ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-900"
                      : "border-slate-200 bg-slate-50 text-slate-500"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <span className="truncate">{step}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Event Timeline */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <h4 className="text-xs font-semibold text-slate-700">
              Dispatch Timeline
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
              {activeRequest.timeline.map((item, idx) => (
                <li key={`${item.label}-${idx}`} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                  <span className="font-mono text-slate-500 tabular-nums shrink-0">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </span>
                  <span>
                    <strong className="font-semibold text-slate-900">{item.label}:</strong>{" "}
                    {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Trigger New SOS Form */}
      {phase === "idle" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Activate Emergency SOS
          </h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sos-type"
                className="block text-sm font-medium text-slate-700"
              >
                Emergency Type
              </label>
              <select
                id="sos-type"
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
              >
                {EMERGENCY_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sos-hospital"
                className="block text-sm font-medium text-slate-700"
              >
                Preferred Participating Hospital
              </label>
              <select
                id="sos-hospital"
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
              >
                {demoHospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="sos-notes"
              className="block text-sm font-medium text-slate-700"
            >
              Situation Notes / Landmark (optional)
            </label>
            <textarea
              id="sos-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Gate 2 entrance, patient conscious, allergy to penicillin"
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-600/20"
            />
          </div>

          {locationMessage && (
            <p className="mt-3 text-xs text-amber-800">{locationMessage}</p>
          )}
          {coords && (
            <p className="mt-3 font-mono text-xs text-emerald-800 tabular-nums">
              Last captured GPS: {coords.lat}, {coords.lng}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
              A 5-second safety countdown starts before dispatch.
            </p>
            <button
              type="button"
              onClick={startCountdown}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              <Siren className="h-4 w-4" aria-hidden="true" />
              Activate Emergency SOS
            </button>
          </div>
        </div>
      )}

      {/* Request History */}
      {!compactModal && requests.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Emergency Request History
          </h3>
          <div className="mt-4 divide-y divide-slate-100">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {req.emergencyType}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono tabular-nums">{req.id}</span> ·{" "}
                    {req.hospitalName} · {new Date(req.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-slate-700">
                    {req.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveRequestId(req.id);
                      setPhase("submitted");
                    }}
                    className="text-xs font-semibold text-[#0F4C81] hover:underline"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (compactModal) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
        <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-xl">
          {content}
        </div>
      </div>
    );
  }

  return content;
}
