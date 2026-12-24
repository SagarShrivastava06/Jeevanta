import type {
  AmbulanceUnit,
  Appointment,
  Hospital,
  HospitalMessage,
  LabReport,
  MedicalReport,
  PersonalRecordEntry,
  UserRole,
} from "@/types/healthcare";

export const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export const roleMetadata: Record<
  UserRole,
  {
    role: UserRole;
    title: string;
    shortTitle: string;
    audience: string;
    description: string;
    imageSrc: string;
    imageAlt: string;
    ctaLogin: string;
    ctaSignup: string;
    allowPublicSignup: boolean;
    dashboardPath: string;
  }
> = {
  patient: {
    role: "patient",
    title: "Patient & User Portal",
    shortTitle: "Patient / User",
    audience: "Individuals and families",
    description:
      "Book hospital appointments, review medical and lab reports, read hospital inbox notices, and activate Emergency SOS with location sharing.",
    imageSrc: "/images/portal-patient.jpg",
    imageAlt: "Patient reviewing healthcare updates on a smartphone at home",
    ctaLogin: "Sign in as Patient",
    ctaSignup: "Create Patient Account",
    allowPublicSignup: true,
    dashboardPath: "/dashboard/patient",
  },
  hospital: {
    role: "hospital",
    title: "Hospital Portal",
    shortTitle: "Hospital",
    audience: "Verified healthcare facilities",
    description:
      "Coordinate incoming emergency notifications, manage appointment requests, review department rosters, and keep bed status organized.",
    imageSrc: "/images/portal-hospital.jpg",
    imageAlt: "Modern hospital care station and reception desk",
    ctaLogin: "Sign in as Hospital",
    ctaSignup: "Register Facility Account",
    allowPublicSignup: true,
    dashboardPath: "/dashboard/hospital",
  },
  ambulance: {
    role: "ambulance",
    title: "Ambulance Portal",
    shortTitle: "Ambulance",
    audience: "Verified responder teams",
    description:
      "Receive emergency SOS dispatches, review patient pickup coordinates, update unit availability, and coordinate hospital handoffs.",
    imageSrc: "/images/portal-ambulance.jpg",
    imageAlt: "Modern white ambulance parked outside a hospital entrance bay",
    ctaLogin: "Sign in as Responder",
    ctaSignup: "Register Ambulance Team",
    allowPublicSignup: true,
    dashboardPath: "/dashboard/ambulance",
  },
};

export const demoHospitals: Hospital[] = [
  {
    id: "hosp-meridian",
    name: "Meridian Heart & Trauma Center",
    city: "Central District",
    address: "140 Care Avenue, Central District",
    phone: "+1 (555) 204-8810",
    emergencyCapable: true,
    verified: true,
    description:
      "Multi-specialty teaching hospital with 24/7 emergency intake, cardiology, orthopedics, and diagnostic imaging.",
    departments: ["Cardiology", "Emergency Medicine", "Internal Medicine", "Orthopedics"],
    bedSummary: "Demo profile — live bed counts require backend sync",
    doctors: [
      {
        id: "doc-rao",
        name: "Dr. Ananya Rao",
        specialty: "Interventional Cardiology",
        department: "Cardiology",
        experienceYears: 14,
        qualifications: "MD, DM Cardiology",
        consultationFee: "$95 (demo)",
        availableSlots: ["09:30 AM", "11:00 AM", "02:15 PM", "04:30 PM"],
      },
      {
        id: "doc-chen",
        name: "Dr. Marcus Chen",
        specialty: "Internal Medicine",
        department: "Internal Medicine",
        experienceYears: 11,
        qualifications: "MD, FACP",
        consultationFee: "$70 (demo)",
        availableSlots: ["10:00 AM", "12:15 PM", "03:00 PM"],
      },
      {
        id: "doc-mehta",
        name: "Dr. Vikram Mehta",
        specialty: "Orthopedic Surgery",
        department: "Orthopedics",
        experienceYears: 16,
        qualifications: "MS Orthopedics",
        consultationFee: "$85 (demo)",
        availableSlots: ["09:00 AM", "01:30 PM", "05:00 PM"],
      },
      {
        id: "doc-brooks",
        name: "Dr. Hannah Brooks",
        specialty: "Emergency Medicine",
        department: "Emergency Medicine",
        experienceYears: 9,
        qualifications: "MD Emergency Medicine",
        consultationFee: "Triage / Urgent",
        availableSlots: ["10:30 AM", "01:00 PM", "03:45 PM"],
      },
    ],
  },
  {
    id: "hosp-northstar",
    name: "Northstar General & Diagnostics",
    city: "Northside",
    address: "880 Riverfront Parkway, Northside",
    phone: "+1 (555) 318-4490",
    emergencyCapable: true,
    verified: true,
    description:
      "Community acute care center offering family medicine, neurology, pediatrics, and accredited pathology labs.",
    departments: ["General Medicine", "Neurology", "Pediatrics", "Dermatology"],
    bedSummary: "Demo profile — live bed counts require backend sync",
    doctors: [
      {
        id: "doc-nair",
        name: "Dr. Priya Nair",
        specialty: "General Physician",
        department: "General Medicine",
        experienceYears: 10,
        qualifications: "MBBS, MD",
        consultationFee: "$60 (demo)",
        availableSlots: ["09:15 AM", "11:30 AM", "03:15 PM", "04:45 PM"],
      },
      {
        id: "doc-patel",
        name: "Dr. Rohan Patel",
        specialty: "Neurology",
        department: "Neurology",
        experienceYears: 13,
        qualifications: "MD, DM Neurology",
        consultationFee: "$105 (demo)",
        availableSlots: ["10:15 AM", "02:00 PM", "04:00 PM"],
      },
      {
        id: "doc-alvarez",
        name: "Dr. Sofia Alvarez",
        specialty: "Pediatrics",
        department: "Pediatrics",
        experienceYears: 8,
        qualifications: "MD Pediatrics",
        consultationFee: "$65 (demo)",
        availableSlots: ["09:45 AM", "12:00 PM", "02:45 PM"],
      },
      {
        id: "doc-kapoor",
        name: "Dr. Neha Kapoor",
        specialty: "Dermatology",
        department: "Dermatology",
        experienceYears: 7,
        qualifications: "MD Dermatology",
        consultationFee: "$75 (demo)",
        availableSlots: ["11:00 AM", "01:45 PM", "05:15 PM"],
      },
    ],
  },
  {
    id: "hosp-lifebridge",
    name: "Lifebridge Memorial Hospital",
    city: "Westgate",
    address: "42 Oakridge Boulevard, Westgate",
    phone: "+1 (555) 490-7721",
    emergencyCapable: true,
    verified: true,
    description:
      "Integrated hospital and regional blood center supporting rapid trauma coordination and outpatient follow-ups.",
    departments: ["Pulmonology", "Endocrinology", "Cardiology", "Ophthalmology"],
    bedSummary: "Demo profile — live bed counts require backend sync",
    doctors: [
      {
        id: "doc-singh",
        name: "Dr. Kabir Singh",
        specialty: "Pulmonology",
        department: "Pulmonology",
        experienceYears: 12,
        qualifications: "MD Pulmonary Medicine",
        consultationFee: "$80 (demo)",
        availableSlots: ["09:00 AM", "11:45 AM", "03:30 PM"],
      },
      {
        id: "doc-okafor",
        name: "Dr. Amara Okafor",
        specialty: "Endocrinology",
        department: "Endocrinology",
        experienceYears: 11,
        qualifications: "MD, FACE",
        consultationFee: "$90 (demo)",
        availableSlots: ["10:00 AM", "01:15 PM", "04:15 PM"],
      },
    ],
  },
];

export const demoAmbulanceUnits: AmbulanceUnit[] = [
  {
    id: "amb-104",
    unitCode: "JV-ALS-104",
    type: "Advanced Life Support",
    driverName: "Arjun Verma",
    station: "Central Dispatch Bay",
    availability: "Available",
    phone: "+1 (555) 911-0104",
  },
  {
    id: "amb-208",
    unitCode: "JV-CCU-208",
    type: "Cardiac Care Unit",
    driverName: "Elena Torres",
    station: "Northside Trauma Annex",
    availability: "Available",
    phone: "+1 (555) 911-0208",
  },
  {
    id: "amb-312",
    unitCode: "JV-BLS-312",
    type: "Basic Life Support",
    driverName: "Daniel Kim",
    station: "Westgate Emergency Depot",
    availability: "Available",
    phone: "+1 (555) 911-0312",
  },
];

export function createInitialAppointments(patientId: string, patientName: string): Appointment[] {
  return [
    {
      id: "apt-1001",
      patientId,
      patientName,
      hospitalId: "hosp-meridian",
      hospitalName: "Meridian Heart & Trauma Center",
      department: "Cardiology",
      doctorId: "doc-rao",
      doctorName: "Dr. Ananya Rao",
      date: "2027-01-08",
      timeSlot: "11:00 AM",
      reason: "Annual preventive cardiac checkup and ECG review",
      status: "Confirmed",
      createdAt: "2026-12-20T09:15:00Z",
    },
    {
      id: "apt-1002",
      patientId,
      patientName,
      hospitalId: "hosp-northstar",
      hospitalName: "Northstar General & Diagnostics",
      department: "General Medicine",
      doctorId: "doc-nair",
      doctorName: "Dr. Priya Nair",
      date: "2027-01-14",
      timeSlot: "03:15 PM",
      reason: "Follow-up consultation after routine lab panel",
      status: "Pending",
      createdAt: "2026-12-22T14:40:00Z",
    },
    {
      id: "apt-0994",
      patientId,
      patientName,
      hospitalId: "hosp-lifebridge",
      hospitalName: "Lifebridge Memorial Hospital",
      department: "Pulmonology",
      doctorId: "doc-singh",
      doctorName: "Dr. Kabir Singh",
      date: "2026-11-18",
      timeSlot: "09:00 AM",
      reason: "Seasonal allergy and breathing evaluation",
      status: "Completed",
      createdAt: "2026-11-10T11:05:00Z",
    },
  ];
}

export function createInitialMedicalReports(patientId: string): MedicalReport[] {
  return [
    {
      id: "mr-2026-441",
      patientId,
      title: "Outpatient Cardiology Consultation Summary",
      reportDate: "2026-12-04",
      hospitalName: "Meridian Heart & Trauma Center",
      doctorName: "Dr. Ananya Rao",
      category: "Cardiology",
      summary:
        "Resting blood pressure within target range (118/76 mmHg). Normal sinus rhythm observed on 12-lead ECG.",
      findings: [
        "Resting heart rate: 68 bpm, regular rhythm.",
        "No chest pain, shortness of breath, or exercise intolerance reported.",
        "Continue current walking routine and hydration habits.",
      ],
      recommendations: [
        "Repeat preventive lipid screening in 6 months.",
        "Schedule annual follow-up in January 2027.",
      ],
      referenceCode: "MR-MER-2026-0441",
    },
    {
      id: "mr-2026-318",
      patientId,
      title: "Pulmonology Follow-Up & Prescription",
      reportDate: "2026-11-18",
      hospitalName: "Lifebridge Memorial Hospital",
      doctorName: "Dr. Kabir Singh",
      category: "Prescription",
      summary:
        "Mild seasonal allergic rhinitis assessed. Spirometry results within normal predicted values.",
      findings: [
        "Lung auscultation clear bilaterally.",
        "Oxygen saturation at rest: 99%.",
      ],
      recommendations: [
        "Saline nasal rinse as needed during high-pollen days.",
        "Consult primary physician if symptoms persist beyond 2 weeks.",
      ],
      referenceCode: "MR-LBM-2026-0318",
    },
    {
      id: "mr-2026-205",
      patientId,
      title: "Chest X-Ray (PA View) Radiology Report",
      reportDate: "2026-10-02",
      hospitalName: "Northstar General & Diagnostics",
      doctorName: "Dr. Priya Nair",
      category: "Imaging",
      summary:
        "Normal cardiomediastinal silhouette. Clear bilateral lung fields with no acute findings.",
      findings: [
        "No pleural effusion or pneumothorax noted.",
        "Bony thorax intact and unremarkable.",
      ],
      recommendations: [
        "No further imaging required at this time.",
      ],
      referenceCode: "IMG-NSG-2026-0205",
    },
  ];
}

export function createInitialLabReports(patientId: string): LabReport[] {
  return [
    {
      id: "lab-9081",
      patientId,
      title: "Complete Blood Count (CBC)",
      testType: "Blood Test",
      uploadDate: "2026-12-16",
      laboratoryName: "Northstar Accredited Pathology Lab",
      orderedBy: "Dr. Priya Nair",
      summary: "All major hematology indices fall within reference intervals.",
      referenceCode: "LAB-NSG-9081",
      parameters: [
        { name: "Hemoglobin", value: "14.2", unit: "g/dL", referenceRange: "13.0–17.0", flag: "Normal" },
        { name: "WBC Count", value: "6.4", unit: "×10³/µL", referenceRange: "4.0–11.0", flag: "Normal" },
        { name: "Platelet Count", value: "248", unit: "×10³/µL", referenceRange: "150–450", flag: "Normal" },
        { name: "Hematocrit", value: "42.1", unit: "%", referenceRange: "38.0–50.0", flag: "Normal" },
      ],
    },
    {
      id: "lab-8974",
      patientId,
      title: "Comprehensive Urinalysis",
      testType: "Urine Test",
      uploadDate: "2026-12-10",
      laboratoryName: "Meridian Clinical Diagnostics",
      orderedBy: "Dr. Marcus Chen",
      summary: "Routine urine screening negative for protein, glucose, and nitrites.",
      referenceCode: "LAB-MER-8974",
      parameters: [
        { name: "pH", value: "6.2", unit: "pH", referenceRange: "4.5–8.0", flag: "Normal" },
        { name: "Specific Gravity", value: "1.018", unit: "SG", referenceRange: "1.005–1.030", flag: "Normal" },
        { name: "Protein", value: "Negative", unit: "", referenceRange: "Negative", flag: "Normal" },
        { name: "Glucose", value: "Negative", unit: "", referenceRange: "Negative", flag: "Normal" },
      ],
    },
    {
      id: "lab-8720",
      patientId,
      title: "Lipid & Fasting Metabolic Panel",
      testType: "Metabolic Panel",
      uploadDate: "2026-11-28",
      laboratoryName: "Meridian Clinical Diagnostics",
      orderedBy: "Dr. Ananya Rao",
      summary: "Slightly elevated LDL cholesterol flagged for routine dietary follow-up.",
      referenceCode: "LAB-MER-8720",
      parameters: [
        { name: "Fasting Glucose", value: "91", unit: "mg/dL", referenceRange: "70–99", flag: "Normal" },
        { name: "Total Cholesterol", value: "194", unit: "mg/dL", referenceRange: "< 200", flag: "Normal" },
        { name: "LDL Cholesterol", value: "118", unit: "mg/dL", referenceRange: "< 100", flag: "High" },
        { name: "HDL Cholesterol", value: "58", unit: "mg/dL", referenceRange: "> 40", flag: "Normal" },
      ],
    },
  ];
}

export function createInitialMessages(patientId: string): HospitalMessage[] {
  return [
    {
      id: "msg-501",
      patientId,
      hospitalName: "Meridian Heart & Trauma Center",
      department: "Appointment Desk",
      subject: "Appointment Confirmed — Dr. Ananya Rao (Jan 8, 11:00 AM)",
      category: "Appointment Confirmation",
      body: "Your preventive cardiology consultation with Dr. Ananya Rao is confirmed for January 8, 2027 at 11:00 AM at 140 Care Avenue, Wing B. Please arrive 15 minutes early and carry a photo ID along with any recent medications list.",
      sentAt: "2026-12-20T09:18:00Z",
      read: false,
      attachments: [
        {
          id: "att-501-a",
          filename: "Appointment-Summary-APT-1001.pdf",
          kind: "Instructions",
          summaryLines: [
            "Check-in Desk: Wing B, 2nd Floor Cardiology Reception",
            "Arrival Window: 10:45 AM (15 minutes prior to slot)",
            "Preparation: Avoid caffeine 2 hours before resting ECG",
          ],
        },
      ],
    },
    {
      id: "msg-502",
      patientId,
      hospitalName: "Northstar General & Diagnostics",
      department: "Pathology & Lab Services",
      subject: "Your Complete Blood Count (CBC) report is ready",
      category: "Lab Report",
      body: "Your Complete Blood Count (CBC) panel ordered by Dr. Priya Nair has been uploaded to your Lab Reports section. All values are within standard reference ranges. Review the report with your doctor at your upcoming visit.",
      sentAt: "2026-12-16T15:42:00Z",
      read: false,
      attachments: [
        {
          id: "att-502-a",
          filename: "LAB-NSG-9081-CBC-Report.pdf",
          kind: "Lab Report",
          summaryLines: [
            "Hemoglobin: 14.2 g/dL (Ref 13.0–17.0)",
            "WBC Count: 6.4 x10^3/uL (Ref 4.0–11.0)",
            "Platelet Count: 248 x10^3/uL (Ref 150–450)",
          ],
        },
      ],
    },
    {
      id: "msg-503",
      patientId,
      hospitalName: "Meridian Heart & Trauma Center",
      department: "Patient Billing",
      subject: "Invoice #INV-2026-4410 — Cardiology Consultation",
      category: "Bill / Invoice",
      body: "Thank you for visiting Meridian Heart & Trauma Center. Attached is your itemized consultation invoice for reference. No further balance is due on this demo statement.",
      sentAt: "2026-12-05T11:20:00Z",
      read: true,
      attachments: [
        {
          id: "att-503-a",
          filename: "INV-2026-4410-Meridian.pdf",
          kind: "Invoice",
          amount: "$95.00 (Demo Statement)",
          summaryLines: [
            "Cardiology Outpatient Consultation: $75.00",
            "12-Lead Resting ECG Screening: $20.00",
            "Total Paid (Demo): $95.00",
            "Status: Settled",
          ],
        },
      ],
    },
    {
      id: "msg-504",
      patientId,
      hospitalName: "Lifebridge Memorial Hospital",
      department: "Pulmonology Clinic",
      subject: "Post-visit care instructions and follow-up reminder",
      category: "Follow-up Instructions",
      body: "Following your November consultation with Dr. Kabir Singh, please continue the recommended preventive routine. Reach out via the hospital appointment desk if you notice persistent coughing or shortness of breath.",
      sentAt: "2026-11-19T08:50:00Z",
      read: true,
      attachments: [],
    },
  ];
}

export function createInitialPersonalRecords(patientId: string): PersonalRecordEntry[] {
  return [
    {
      id: "rec-1",
      patientId,
      category: "Allergy",
      title: "Penicillin (Mild Rash)",
      detail: "Documented mild skin reaction in 2019; discuss alternatives before antibiotics.",
      recordedDate: "2019-06-12",
      source: "Self-reported",
    },
    {
      id: "rec-2",
      patientId,
      category: "Vaccination",
      title: "Annual Influenza Vaccine",
      detail: "Standard quadrivalent dose administered at Northside Clinic.",
      recordedDate: "2026-10-14",
      source: "Northstar General & Diagnostics",
    },
    {
      id: "rec-3",
      patientId,
      category: "Condition",
      title: "Borderline LDL Cholesterol",
      detail: "Lifestyle and dietary guidance initiated; next panel scheduled mid-2027.",
      recordedDate: "2026-11-28",
      source: "Meridian Heart & Trauma Center",
    },
  ];
}
