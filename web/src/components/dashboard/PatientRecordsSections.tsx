"use client";

import { useState, type FormEvent } from "react";
import { Download, Eye, Mail, MailOpen, Paperclip, Plus, Trash2, X } from "lucide-react";
import { downloadPdfDocument } from "@/lib/pdf";
import type {
  HospitalMessage,
  LabReport,
  MedicalReport,
  PersonalRecordEntry,
  UserProfile,
} from "@/types/healthcare";

export function PreviousReportsView({
  user,
  reports,
}: {
  user: UserProfile;
  reports: MedicalReport[];
}) {
  const [category, setCategory] = useState<string>("All");
  const [selected, setSelected] = useState<MedicalReport | null>(null);

  const categories = ["All", "Cardiology", "Imaging", "Prescription", "Consultation", "Discharge Summary"];
  const visible =
    category === "All"
      ? reports
      : reports.filter((r) => r.category === category);

  const downloadReport = (report: MedicalReport) => {
    downloadPdfDocument({
      filename: `${report.referenceCode}.pdf`,
      title: report.title,
      subtitle: "General Medical Report Summary",
      referenceCode: report.referenceCode,
      metadata: [
        { label: "Patient", value: user.fullName },
        { label: "Hospital", value: report.hospitalName },
        { label: "Physician", value: report.doctorName },
        { label: "Category", value: report.category },
        { label: "Report Date", value: report.reportDate },
      ],
      sections: [
        { heading: "Clinical Summary", lines: [report.summary] },
        { heading: "Findings", lines: report.findings.map((f) => `- ${f}`) },
        { heading: "Recommendations", lines: report.recommendations.map((r) => `- ${r}`) },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Previous Reports
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          General consultation summaries, imaging reports, and prescriptions. Diagnostic
          blood and urine tests are listed separately under Lab Reports.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No medical reports found in this category.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {visible.map((report) => (
            <div
              key={report.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-xs text-slate-500">
                  {report.category} ·{" "}
                  <span className="font-mono tabular-nums">{report.reportDate}</span> ·{" "}
                  <span className="font-mono tabular-nums">{report.referenceCode}</span>
                </p>
                <h2 className="mt-1 text-base font-semibold text-slate-900">
                  {report.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {report.hospitalName} · {report.doctorName}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelected(report)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => downloadReport(report)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {selected.referenceCode} · {selected.reportDate}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {selected.title}
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  {selected.hospitalName} · {selected.doctorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close report preview"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 space-y-4 text-sm text-slate-700">
              <div>
                <h4 className="font-semibold text-slate-900">Summary</h4>
                <p className="mt-1 leading-6">{selected.summary}</p>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Findings</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {selected.findings.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Recommendations</h4>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {selected.recommendations.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => downloadReport(selected)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function LabReportsView({
  user,
  labs,
}: {
  user: UserProfile;
  labs: LabReport[];
}) {
  const [filterType, setFilterType] = useState("All");
  const types = ["All", "Blood Test", "Urine Test", "Metabolic Panel", "Imaging & Diagnostics"];

  const visible =
    filterType === "All" ? labs : labs.filter((l) => l.testType === filterType);

  const downloadLab = (lab: LabReport) => {
    downloadPdfDocument({
      filename: `${lab.referenceCode}.pdf`,
      title: lab.title,
      subtitle: `Diagnostic Laboratory Report — ${lab.testType}`,
      referenceCode: lab.referenceCode,
      metadata: [
        { label: "Patient", value: user.fullName },
        { label: "Laboratory", value: lab.laboratoryName },
        { label: "Ordered By", value: lab.orderedBy },
        { label: "Upload Date", value: lab.uploadDate },
      ],
      sections: [
        { heading: "Diagnostic Summary", lines: [lab.summary] },
        {
          heading: "Test Parameters",
          lines: lab.parameters.map(
            (p) =>
              `${p.name}: ${p.value} ${p.unit} (Ref: ${p.referenceRange}) — ${p.flag}`
          ),
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Lab Reports
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Dedicated pathology and diagnostic panels (blood tests, urine tests, and
          metabolic screenings), kept separate from general medical consultation reports.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {types.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filterType === t
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          No laboratory reports match this filter.
        </div>
      ) : (
        <div className="space-y-5">
          {visible.map((lab) => (
            <article
              key={lab.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-teal-800">
                    Laboratory · {lab.testType} · Uploaded{" "}
                    <span className="font-mono tabular-nums">{lab.uploadDate}</span>
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {lab.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {lab.laboratoryName} · Ordered by {lab.orderedBy}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadLab(lab)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#0F4C81] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download PDF
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-5 py-2.5">Parameter</th>
                      <th className="px-5 py-2.5 text-right">Result</th>
                      <th className="px-5 py-2.5">Reference Range</th>
                      <th className="px-5 py-2.5">Assessment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lab.parameters.map((param) => (
                      <tr key={param.name}>
                        <td className="px-5 py-2.5 font-medium text-slate-900">
                          {param.name}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono text-xs text-slate-800 tabular-nums">
                          {param.value} {param.unit}
                        </td>
                        <td className="px-5 py-2.5 font-mono text-xs text-slate-500 tabular-nums">
                          {param.referenceRange}
                        </td>
                        <td className="px-5 py-2.5">
                          <span
                            className={`text-xs font-semibold ${
                              param.flag === "Normal"
                                ? "text-emerald-700"
                                : "text-amber-700"
                            }`}
                          >
                            {param.flag}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function HospitalMessagesView({
  user,
  messages,
  onToggleRead,
}: {
  user: UserProfile;
  messages: HospitalMessage[];
  onToggleRead: (id: string, read: boolean) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    messages[0]?.id ?? null
  );
  const selected = messages.find((m) => m.id === selectedId) ?? messages[0] ?? null;

  const openMessage = (msg: HospitalMessage) => {
    setSelectedId(msg.id);
    if (!msg.read) {
      onToggleRead(msg.id, true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Hospital Messages & Inbox
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Internal Jeevanta inbox for appointment confirmations, lab notices,
          invoices, and care instructions. External email delivery is not connected yet.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5">
          {messages.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-600">
              Your hospital inbox is empty.
            </p>
          ) : (
            messages.map((msg) => {
              const active = selected?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => openMessage(msg)}
                  className={`w-full p-4 text-left transition-colors ${
                    active ? "bg-sky-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-semibold text-slate-800">
                      {msg.hospitalName}
                    </span>
                    <span className="shrink-0 font-mono text-slate-500 tabular-nums">
                      {new Date(msg.sentAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-sm ${
                      msg.read ? "font-normal text-slate-700" : "font-semibold text-slate-900"
                    }`}
                  >
                    {msg.subject}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {msg.read ? "Read" : "Unread"} · {msg.category}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          {!selected ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Select a hospital message to read its details.
            </p>
          ) : (
            <div>
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-medium text-[#0F4C81]">
                    {selected.hospitalName} · {selected.department}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">
                    {selected.subject}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                    {new Date(selected.sentAt).toLocaleString()} · {selected.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleRead(selected.id, !selected.read)}
                  className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {selected.read ? (
                    <>
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Unread
                    </>
                  ) : (
                    <>
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark Read
                    </>
                  )}
                </button>
              </div>

              <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-700">
                {selected.body}
              </p>

              {selected.attachments.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    Attachments
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {selected.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {att.filename}
                          </p>
                          <p className="text-xs text-slate-500">
                            {att.kind}
                            {att.amount ? ` · ${att.amount}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            downloadPdfDocument({
                              filename: att.filename,
                              title: att.filename.replace(/\.pdf$/i, ""),
                              subtitle: `${selected.hospitalName} — ${att.kind}`,
                              referenceCode: att.id.toUpperCase(),
                              metadata: [
                                { label: "Patient", value: user.fullName },
                                { label: "Hospital", value: selected.hospitalName },
                                { label: "Department", value: selected.department },
                                {
                                  label: "Date",
                                  value: new Date(selected.sentAt).toLocaleDateString(),
                                },
                              ],
                              sections: [
                                {
                                  heading: "Document Details",
                                  lines: att.summaryLines,
                                },
                              ],
                            })
                          }
                          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#0F4C81] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B3A63]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          Download PDF
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MedicalRecordsView({
  user,
  records,
  onAddRecord,
  onDeleteRecord,
}: {
  user: UserProfile;
  records: PersonalRecordEntry[];
  onAddRecord: (entry: PersonalRecordEntry) => void;
  onDeleteRecord: (id: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<PersonalRecordEntry["category"]>("Allergy");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [recordedDate, setRecordedDate] = useState("2026-12-24");

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddRecord({
      id: `rec-${Date.now().toString(36)}`,
      patientId: user.id,
      category,
      title: title.trim(),
      detail: detail.trim() || "Patient-added personal record note.",
      recordedDate,
      source: "Self-reported",
    });
    setTitle("");
    setDetail("");
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Medical Records
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize allergies, conditions, medications, vaccinations, and surgical
            history in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B3A63]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Record
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="rec-cat" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="rec-cat"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as PersonalRecordEntry["category"])
                }
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option>Allergy</option>
                <option>Condition</option>
                <option>Medication</option>
                <option>Vaccination</option>
                <option>Surgery</option>
              </select>
            </div>
            <div>
              <label htmlFor="rec-title" className="block text-sm font-medium text-slate-700">
                Title
              </label>
              <input
                id="rec-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Asthma, Vitamin D3"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                required
              />
            </div>
            <div>
              <label htmlFor="rec-date" className="block text-sm font-medium text-slate-700">
                Date
              </label>
              <input
                id="rec-date"
                type="date"
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
          <div>
            <label htmlFor="rec-detail" className="block text-sm font-medium text-slate-700">
              Notes
            </label>
            <textarea
              id="rec-detail"
              rows={2}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Dosage, physician note, or reaction details..."
              className="mt-1.5 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B3A63]"
            >
              Save Record
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {records.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">
            No personal medical records added yet.
          </p>
        ) : (
          records.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-start"
            >
              <div>
                <p className="text-xs text-slate-500">
                  {rec.category} ·{" "}
                  <span className="font-mono tabular-nums">{rec.recordedDate}</span> ·{" "}
                  {rec.source}
                </p>
                <h2 className="mt-1 text-base font-semibold text-slate-900">
                  {rec.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{rec.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteRecord(rec.id)}
                aria-label={`Remove ${rec.title}`}
                className="inline-flex w-fit items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
