export type UserRole = "patient" | "hospital" | "ambulance";

export type AppointmentStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";

export type EmergencyStatus =
  | "Initiated"
  | "Coordinating Ambulance"
  | "Ambulance Assigned"
  | "Hospital Notified"
  | "Resolved"
  | "Cancelled";

export interface UserProfile {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  organizationName?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  address?: string;
  allergies?: string;
  chronicConditions?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  createdAt: string;
  notificationPrefs?: {
    appointments: boolean;
    labReports: boolean;
    messages: boolean;
    emergencyAlerts: boolean;
  };
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  department: string;
  experienceYears: number;
  qualifications: string;
  consultationFee: string;
  availableSlots: string[];
}

export interface Hospital {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  emergencyCapable: boolean;
  verified: boolean;
  description: string;
  departments: string[];
  bedSummary: string;
  doctors: Doctor[];
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  hospitalId: string;
  hospitalName: string;
  department: string;
  doctorId: string;
  doctorName: string;
  date: string;
  timeSlot: string;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface MedicalReport {
  id: string;
  patientId: string;
  title: string;
  reportDate: string;
  hospitalName: string;
  doctorName: string;
  category: "Consultation" | "Imaging" | "Discharge Summary" | "Prescription" | "Cardiology";
  summary: string;
  findings: string[];
  recommendations: string[];
  referenceCode: string;
}

export interface LabParameter {
  name: string;
  value: string;
  unit: string;
  referenceRange: string;
  flag: "Normal" | "High" | "Low";
}

export interface LabReport {
  id: string;
  patientId: string;
  title: string;
  testType: "Blood Test" | "Urine Test" | "Imaging & Diagnostics" | "Metabolic Panel";
  uploadDate: string;
  laboratoryName: string;
  orderedBy: string;
  summary: string;
  parameters: LabParameter[];
  referenceCode: string;
}

export interface MessageAttachment {
  id: string;
  filename: string;
  kind: "Invoice" | "Medical Report" | "Lab Report" | "Instructions";
  summaryLines: string[];
  amount?: string;
}

export interface HospitalMessage {
  id: string;
  patientId: string;
  hospitalName: string;
  department: string;
  subject: string;
  category:
    | "Appointment Confirmation"
    | "Appointment Reminder"
    | "Medical Report"
    | "Lab Report"
    | "Bill / Invoice"
    | "Follow-up Instructions";
  body: string;
  sentAt: string;
  read: boolean;
  attachments: MessageAttachment[];
}

export interface PersonalRecordEntry {
  id: string;
  patientId: string;
  category: "Allergy" | "Condition" | "Medication" | "Vaccination" | "Surgery";
  title: string;
  detail: string;
  recordedDate: string;
  source: string;
}

export interface EmergencyRequest {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  emergencyType: string;
  notes: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string;
  hospitalId: string;
  hospitalName: string;
  assignedAmbulanceId: string | null;
  assignedAmbulanceUnit: string | null;
  status: EmergencyStatus;
  createdAt: string;
  updatedAt: string;
  timeline: Array<{
    label: string;
    timestamp: string;
    detail: string;
  }>;
}

export interface AmbulanceUnit {
  id: string;
  unitCode: string;
  type: "Advanced Life Support" | "Basic Life Support" | "Cardiac Care Unit";
  driverName: string;
  station: string;
  availability: "Available" | "Dispatched" | "Maintenance";
  phone: string;
}
