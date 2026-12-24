export const landingNavLinks = [
  { label: "Home", href: "#home" },
  { label: "About Us", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Contact", href: "#contact" },
] as const;

export const demoStatistics = [
  {
    value: "24/7",
    label: "Emergency coordination workflow",
    context: "Demo design target",
  },
  {
    value: "3",
    label: "Connected role portals",
    context: "Patient, hospital & ambulance",
  },
  {
    value: "7",
    label: "Core healthcare modules",
    context: "Appointments through SOS",
  },
  {
    value: "1",
    label: "Unified health profile",
    context: "Reports, labs & messages",
  },
] as const;

export const landingServices = [
  {
    number: "01",
    title: "Emergency Ambulance",
    description:
      "Trigger a location-aware SOS request with confirmation countdown, connecting patients directly to verified ambulance units and participating hospitals.",
    featured: true,
    imageSrc: "/images/portal-ambulance.jpg",
    imageAlt: "Modern ambulance parked outside a hospital entrance bay",
  },
  {
    number: "02",
    title: "Hospital Network",
    description:
      "Browse verified hospital profiles, medical departments, and specialist doctors through one structured directory.",
    featured: false,
  },
  {
    number: "03",
    title: "Book Appointments",
    description:
      "Search hospitals, select a department and doctor, request a preferred slot, and track status from pending to confirmed.",
    featured: false,
  },
  {
    number: "04",
    title: "Blood Donation",
    description:
      "Connect blood donors with hospitals and regional blood centers when urgent matching is required.",
    featured: true,
    imageSrc: "/images/blood-donation-care.jpg",
    imageAlt: "Modern sunlit blood donation and diagnostics lounge",
  },
  {
    number: "05",
    title: "Organ Donation Awareness",
    description:
      "Access responsible guidance and clear information on organ donation awareness and family consent.",
    featured: false,
  },
  {
    number: "06",
    title: "Medicine Finder",
    description:
      "Locate participating pharmacies and prepare for verified inventory lookup through upcoming backend integration.",
    featured: false,
  },
  {
    number: "07",
    title: "Medical Records",
    description:
      "Organize previous consultation summaries, distinct laboratory test panels, allergies, and downloadable PDF documents securely.",
    featured: false,
  },
] as const;

export const howItWorksSteps = [
  {
    step: "01",
    title: "Choose your portal",
    description:
      "Sign in as a patient, hospital team, or ambulance responder using dedicated role-aware authentication.",
  },
  {
    step: "02",
    title: "Connect care and records",
    description:
      "Request appointments, access medical and lab reports as downloadable PDFs, and receive structured hospital inbox messages.",
  },
  {
    step: "03",
    title: "Coordinate emergency response",
    description:
      "Activate Emergency SOS to capture GPS coordinates, alert participating hospitals, and coordinate ambulance dispatch status.",
  },
] as const;

export const whyChooseItems = [
  {
    title: "Role-aware security",
    description:
      "Designed for Firebase Authentication and server-side token verification with separate patient, hospital, and ambulance access boundaries.",
  },
  {
    title: "Multi-hospital connectivity",
    description:
      "Patients are never locked into a single clinic. Hospitals, departments, reports, and emergency intake share one clean data model.",
  },
  {
    title: "Everyday convenience",
    description:
      "Appointments, general medical reports, blood and urine lab results, and hospital invoices stay organized in one calm workspace.",
  },
  {
    title: "Emergency coordination",
    description:
      "A clear SOS workflow with countdown safeguard, cancel protection, GPS coordinate capture, and live status progression.",
  },
] as const;
