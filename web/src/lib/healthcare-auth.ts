import type { User as FirebaseUser } from "firebase/auth";
import { apiBaseUrl } from "@/data/healthcare";
import type { UserProfile, UserRole } from "@/types/healthcare";

interface BackendProfile {
  full_name: string;
  phone: string | null;
  organization_name: string | null;
  date_of_birth: string | null;
  blood_group: string | null;
  address: string | null;
  allergies: string | null;
  chronic_conditions: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  notify_appointments: boolean;
  notify_lab_reports: boolean;
  notify_messages: boolean;
  notify_emergency: boolean;
}

export interface BackendUser {
  id: string;
  firebase_uid: string;
  email: string;
  email_verified: boolean;
  role: UserRole;
  account_status: string;
  verification_status: string;
  created_at: string;
  profile: BackendProfile | null;
}

interface AuthSyncResponse {
  user: BackendUser;
  created: boolean;
  claims_synced: boolean;
}

export class BackendAuthError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "BackendAuthError";
  }
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();

    if (
      typeof body === "object" &&
      body !== null &&
      "detail" in body
    ) {
      const detail = body.detail;

      if (typeof detail === "string") return detail;

      if (Array.isArray(detail)) {
        return detail
          .map((item) =>
            typeof item === "object" &&
            item !== null &&
            "msg" in item
              ? String(item.msg)
              : String(item)
          )
          .join("; ");
      }
    }
  } catch {
    // Use the generic message below if the response is not JSON.
  }

  return `Backend request failed (${response.status}). Please try again.`;
}

async function backendRequest<T>(
  endpoint: string,
  firebaseUser: FirebaseUser,
  options: RequestInit = {},
): Promise<T> {
  const token = await firebaseUser.getIdToken();

  const response = await fetch(`${apiBaseUrl}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new BackendAuthError(
      await getErrorMessage(response),
      response.status,
    );
  }

  return (await response.json()) as T;
}

export async function syncFirebaseUser(
  firebaseUser: FirebaseUser,
  input: {
    requestedRole: UserRole;
    fullName: string;
    phone?: string;
    organizationName?: string;
  },
): Promise<BackendUser> {
  const result = await backendRequest<AuthSyncResponse>(
    "/auth/sync",
    firebaseUser,
    {
      method: "POST",
      body: JSON.stringify({
        requested_role: input.requestedRole,
        full_name: input.fullName,
        phone: input.phone || null,
        organization_name: input.organizationName || null,
      }),
    },
  );

  return result.user;
}

export async function fetchCurrentBackendUser(
  firebaseUser: FirebaseUser,
): Promise<BackendUser> {
  return backendRequest<BackendUser>("/auth/me", firebaseUser);
}


export async function updateBackendProfile(
  firebaseUser: FirebaseUser,
  patch: Partial<UserProfile>,
): Promise<BackendProfile> {
  const payload: Record<string, unknown> = {};

  if ("fullName" in patch) payload.full_name = patch.fullName;
  if ("phone" in patch) payload.phone = patch.phone;
  if ("organizationName" in patch)
    payload.organization_name = patch.organizationName;
  if ("dateOfBirth" in patch)
    payload.date_of_birth = patch.dateOfBirth || null;
  if ("bloodGroup" in patch) payload.blood_group = patch.bloodGroup || null;
  if ("address" in patch) payload.address = patch.address;
  if ("allergies" in patch) payload.allergies = patch.allergies;
  if ("chronicConditions" in patch)
    payload.chronic_conditions = patch.chronicConditions;
  if ("emergencyContactName" in patch)
    payload.emergency_contact_name = patch.emergencyContactName;
  if ("emergencyContactPhone" in patch)
    payload.emergency_contact_phone = patch.emergencyContactPhone;

  if (patch.notificationPrefs) {
    const prefs = patch.notificationPrefs;

    if ("appointments" in prefs)
      payload.notify_appointments = prefs.appointments;
    if ("labReports" in prefs)
      payload.notify_lab_reports = prefs.labReports;
    if ("messages" in prefs)
      payload.notify_messages = prefs.messages;
    if ("emergencyAlerts" in prefs)
      payload.notify_emergency = prefs.emergencyAlerts;
  }

  return backendRequest<BackendProfile>("/auth/profile", firebaseUser, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}


export function mapBackendUserToProfile(
  backendUser: BackendUser,
  firebaseUser: FirebaseUser,
  fallback?: UserProfile | null,
): UserProfile {
  const profile = backendUser.profile;

  return {
    id: backendUser.firebase_uid,
    role: backendUser.role,
    fullName:
      profile?.full_name ||
      fallback?.fullName ||
      firebaseUser.displayName ||
      "Jeevanta User",
    email: backendUser.email || firebaseUser.email || "",
    phone:
      profile?.phone ||
      fallback?.phone ||
      firebaseUser.phoneNumber ||
      "",
    organizationName:
      profile?.organization_name ||
      fallback?.organizationName ||
      undefined,
    dateOfBirth:
      profile?.date_of_birth ||
      fallback?.dateOfBirth ||
      undefined,
    bloodGroup:
      profile?.blood_group ||
      fallback?.bloodGroup ||
      undefined,
    address:
      profile?.address ||
      fallback?.address ||
      undefined,
    allergies:
      profile?.allergies ||
      fallback?.allergies ||
      undefined,
    chronicConditions:
      profile?.chronic_conditions ||
      fallback?.chronicConditions ||
      undefined,
    emergencyContactName:
      profile?.emergency_contact_name ||
      fallback?.emergencyContactName ||
      undefined,
    emergencyContactPhone:
      profile?.emergency_contact_phone ||
      fallback?.emergencyContactPhone ||
      undefined,
    createdAt: backendUser.created_at,
    notificationPrefs: {
      appointments:
        profile?.notify_appointments ??
        fallback?.notificationPrefs?.appointments ??
        true,
      labReports:
        profile?.notify_lab_reports ??
        fallback?.notificationPrefs?.labReports ??
        true,
      messages:
        profile?.notify_messages ??
        fallback?.notificationPrefs?.messages ??
        true,
      emergencyAlerts:
        profile?.notify_emergency ??
        fallback?.notificationPrefs?.emergencyAlerts ??
        true,
    },
  };
}
