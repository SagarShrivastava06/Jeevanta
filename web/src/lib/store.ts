import type {
  Appointment,
  EmergencyRequest,
  HospitalMessage,
  LabReport,
  MedicalReport,
  PersonalRecordEntry,
  UserProfile,
  UserRole,
} from "@/types/healthcare";
import {
  createInitialAppointments,
  createInitialLabReports,
  createInitialMedicalReports,
  createInitialMessages,
  createInitialPersonalRecords,
} from "@/data/healthcare";

const KEYS = {
  accounts: "jeevanta_accounts_v1",
  session: "jeevanta_session_v1",
  appointments: "jeevanta_appointments_v1",
  medicalReports: "jeevanta_medical_reports_v1",
  labReports: "jeevanta_lab_reports_v1",
  messages: "jeevanta_messages_v1",
  records: "jeevanta_personal_records_v1",
  emergencies: "jeevanta_emergencies_v1",
} as const;

export interface StoredAccount {
  profile: UserProfile;
  passwordSalt: string;
  passwordHash: string;
}

export interface StoredSession {
  userId: string;
  role: UserRole;
  rememberMe: boolean;
  provider: "firebase" | "local-preview";
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(storage: Storage, key: string, value: T): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function loadAccounts(): StoredAccount[] {
  if (!isBrowser()) return [];
  return readJson<StoredAccount[]>(window.localStorage, KEYS.accounts, []);
}

export function saveAccounts(accounts: StoredAccount[]): void {
  if (!isBrowser()) return;
  writeJson(window.localStorage, KEYS.accounts, accounts);
}

export function loadSession(): StoredSession | null {
  if (!isBrowser()) return null;
  const sessionItem = readJson<StoredSession | null>(
    window.sessionStorage,
    KEYS.session,
    null
  );
  if (sessionItem) return sessionItem;
  return readJson<StoredSession | null>(window.localStorage, KEYS.session, null);
}

export function saveSession(session: StoredSession | null): void {
  if (!isBrowser()) return;
  window.sessionStorage.removeItem(KEYS.session);
  window.localStorage.removeItem(KEYS.session);
  if (!session) return;
  const target = session.rememberMe ? window.localStorage : window.sessionStorage;
  writeJson(target, KEYS.session, session);
}

export function loadUserProfile(userId: string): UserProfile | null {
  const account = loadAccounts().find((item) => item.profile.id === userId);
  return account?.profile ?? null;
}

export function updateStoredProfile(updated: UserProfile): void {
  const accounts = loadAccounts();
  const next = accounts.map((acc) =>
    acc.profile.id === updated.id ? { ...acc, profile: updated } : acc
  );
  saveAccounts(next);
}

export function ensureSeededPatientData(patientId: string, patientName: string): void {
  if (!isBrowser()) return;

  const allAppointments = readJson<Appointment[]>(
    window.localStorage,
    KEYS.appointments,
    []
  );
  if (!allAppointments.some((a) => a.patientId === patientId)) {
    writeJson(window.localStorage, KEYS.appointments, [
      ...createInitialAppointments(patientId, patientName),
      ...allAppointments,
    ]);
  }

  const allMedReports = readJson<MedicalReport[]>(
    window.localStorage,
    KEYS.medicalReports,
    []
  );
  if (!allMedReports.some((r) => r.patientId === patientId)) {
    writeJson(window.localStorage, KEYS.medicalReports, [
      ...createInitialMedicalReports(patientId),
      ...allMedReports,
    ]);
  }

  const allLabReports = readJson<LabReport[]>(
    window.localStorage,
    KEYS.labReports,
    []
  );
  if (!allLabReports.some((r) => r.patientId === patientId)) {
    writeJson(window.localStorage, KEYS.labReports, [
      ...createInitialLabReports(patientId),
      ...allLabReports,
    ]);
  }

  const allMessages = readJson<HospitalMessage[]>(
    window.localStorage,
    KEYS.messages,
    []
  );
  if (!allMessages.some((m) => m.patientId === patientId)) {
    writeJson(window.localStorage, KEYS.messages, [
      ...createInitialMessages(patientId),
      ...allMessages,
    ]);
  }

  const allRecords = readJson<PersonalRecordEntry[]>(
    window.localStorage,
    KEYS.records,
    []
  );
  if (!allRecords.some((r) => r.patientId === patientId)) {
    writeJson(window.localStorage, KEYS.records, [
      ...createInitialPersonalRecords(patientId),
      ...allRecords,
    ]);
  }
}

export function getAppointments(patientId?: string): Appointment[] {
  if (!isBrowser()) return [];
  const all = readJson<Appointment[]>(window.localStorage, KEYS.appointments, []);
  return patientId ? all.filter((a) => a.patientId === patientId) : all;
}

export function saveAppointments(items: Appointment[]): void {
  if (!isBrowser()) return;
  writeJson(window.localStorage, KEYS.appointments, items);
}

export function getMedicalReports(patientId: string): MedicalReport[] {
  if (!isBrowser()) return [];
  const all = readJson<MedicalReport[]>(
    window.localStorage,
    KEYS.medicalReports,
    []
  );
  return all.filter((r) => r.patientId === patientId);
}

export function getLabReports(patientId: string): LabReport[] {
  if (!isBrowser()) return [];
  const all = readJson<LabReport[]>(window.localStorage, KEYS.labReports, []);
  return all.filter((r) => r.patientId === patientId);
}

export function getMessages(patientId: string): HospitalMessage[] {
  if (!isBrowser()) return [];
  const all = readJson<HospitalMessage[]>(window.localStorage, KEYS.messages, []);
  return all.filter((m) => m.patientId === patientId);
}

export function saveAllMessages(next: HospitalMessage[]): void {
  if (!isBrowser()) return;
  writeJson(window.localStorage, KEYS.messages, next);
}

export function getAllMessages(): HospitalMessage[] {
  if (!isBrowser()) return [];
  return readJson<HospitalMessage[]>(window.localStorage, KEYS.messages, []);
}

export function getPersonalRecords(patientId: string): PersonalRecordEntry[] {
  if (!isBrowser()) return [];
  const all = readJson<PersonalRecordEntry[]>(
    window.localStorage,
    KEYS.records,
    []
  );
  return all.filter((r) => r.patientId === patientId);
}

export function savePersonalRecords(patientId: string, entries: PersonalRecordEntry[]): void {
  if (!isBrowser()) return;
  const others = readJson<PersonalRecordEntry[]>(
    window.localStorage,
    KEYS.records,
    []
  ).filter((r) => r.patientId !== patientId);
  writeJson(window.localStorage, KEYS.records, [...entries, ...others]);
}

export function getEmergencies(patientId?: string): EmergencyRequest[] {
  if (!isBrowser()) return [];
  const all = readJson<EmergencyRequest[]>(
    window.localStorage,
    KEYS.emergencies,
    []
  );
  return patientId ? all.filter((e) => e.patientId === patientId) : all;
}

export function saveEmergencies(items: EmergencyRequest[]): void {
  if (!isBrowser()) return;
  writeJson(window.localStorage, KEYS.emergencies, items);
}
