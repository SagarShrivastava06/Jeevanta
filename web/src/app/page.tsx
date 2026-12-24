
const services = [
  {
    icon: "🩸",
    title: "Blood Donation",
    description: "Connect with blood donors and find blood availability when every second matters.",
  },
  {
    icon: "🚑",
    title: "Emergency Ambulance",
    description: "Request emergency assistance and connect with nearby ambulance services.",
  },
  {
    icon: "🏥",
    title: "Hospital Network",
    description: "Discover hospitals, doctors, available beds and healthcare facilities.",
  },
  {
    icon: "💊",
    title: "Medicine Finder",
    description: "Find nearby pharmacies and check medicine availability.",
  },
  {
    icon: "📋",
    title: "Medical Records",
    description: "Keep your medical reports and healthcare information organized.",
  },
  {
    icon: "❤️",
    title: "Organ Donation",
    description: "Spread awareness and learn about responsible organ donation.",
  },
];

const loginOptions = [
  {
    icon: "👤",
    title: "User Login",
    description: "Access healthcare services, manage medical records and request emergency assistance.",
    role: "PATIENT & USER",
    color: "blue",
  },
  {
    icon: "🏥",
    title: "Hospital Login",
    description: "Manage hospital information, doctors, patients and bed availability.",
    role: "HEALTHCARE PROVIDER",
    color: "green",
  },
  {
    icon: "🚑",
    title: "Ambulance Login",
    description: "Manage emergency requests, ambulance availability and patient pickups.",
    role: "EMERGENCY RESPONDER",
    color: "orange",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="#" className="flex items-center gap-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-2xl text-white">
              ✚
            </span>
            <span className="text-2xl font-extrabold tracking-tight text-blue-700">
              Jeevanta<span className="text-red-500">.</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
            <a href="#home" className="hover:text-blue-600">Home</a>
            <a href="#about" className="hover:text-blue-600">About</a>
            <a href="#services" className="hover:text-blue-600">Services</a>
            <a href="#login" className="hover:text-blue-600">Login</a>
          </div>

          <a
            href="#login"
            className="rounded-full bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
          >
            Get Started →
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-cyan-50"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 md:grid-cols-2 md:py-32">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-green-500" />
              Connected Healthcare Ecosystem
            </div>

            <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              Healthcare That
              <span className="block text-blue-600">Connects Lives.</span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              One platform connecting patients, hospitals, ambulances and
              blood donors to make healthcare more accessible, coordinated
              and responsive.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#services"
                className="rounded-xl bg-blue-600 px-7 py-4 font-bold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-1 hover:bg-blue-700"
              >
                Explore Services →
              </a>
              <a
                href="#login"
                className="rounded-xl border border-slate-300 bg-white px-7 py-4 font-bold text-slate-700 transition hover:border-blue-500 hover:text-blue-600"
              >
                Login / Register
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-8 text-sm">
              <div>
                <p className="text-2xl font-extrabold text-blue-700">24/7</p>
                <p className="text-slate-500">Emergency Access</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-blue-700">3</p>
                <p className="text-slate-500">Connected Portals</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-blue-700">1</p>
                <p className="text-slate-500">Unified Platform</p>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative flex items-center justify-center">
            <div className="absolute h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />

            <div className="relative w-full max-w-md rounded-[2rem] border border-blue-100 bg-white p-8 shadow-2xl shadow-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-400">
                    JEEVANTA CARE
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold text-slate-800">
                    Healthcare Hub
                  </h2>
                </div>
                <span className="text-4xl">❤️</span>
              </div>

              <div className="my-8 flex h-48 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400">
                <span className="text-8xl text-white">✚</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-blue-50 p-4">
                  <span className="text-2xl">🚑</span>
                  <p className="mt-2 font-bold text-slate-800">Ambulance</p>
                  <p className="text-xs text-slate-500">Emergency support</p>
                </div>
                <div className="rounded-xl bg-red-50 p-4">
                  <span className="text-2xl">🩸</span>
                  <p className="mt-2 font-bold text-slate-800">Blood Bank</p>
                  <p className="text-xs text-slate-500">Donor network</p>
                </div>
                <div className="rounded-xl bg-green-50 p-4">
                  <span className="text-2xl">🏥</span>
                  <p className="mt-2 font-bold text-slate-800">Hospitals</p>
                  <p className="text-xs text-slate-500">Connected care</p>
                </div>
                <div className="rounded-xl bg-orange-50 p-4">
                  <span className="text-2xl">💊</span>
                  <p className="mt-2 font-bold text-slate-800">Medicines</p>
                  <p className="text-xs text-slate-500">Find pharmacies</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Section */}
      <section id="emergency" className="bg-red-50 px-6 py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 rounded-2xl border border-red-100 bg-white p-8 shadow-sm md:flex-row">
          <div>
            <p className="font-bold uppercase tracking-widest text-red-600">
              Emergency Assistance
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              Need emergency medical assistance?
            </h2>
            <p className="mt-2 text-slate-600">
              Access the emergency response service through your Jeevanta account.
            </p>
          </div>
          <a
            href="#login"
            className="whitespace-nowrap rounded-xl bg-red-600 px-8 py-4 font-bold text-white transition hover:bg-red-700"
          >
            🚨 Emergency SOS
          </a>
        </div>
      </section>

      {/* About */}
      <section id="about" className="px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="font-bold uppercase tracking-widest text-blue-600">
            About Jeevanta
          </p>
          <h2 className="mt-3 text-4xl font-extrabold text-slate-900">
            One Request. Connected Healthcare.
          </h2>
          <p className="mt-6 text-lg leading-8 text-slate-600">
            Jeevanta aims to bring different healthcare services together
            on a unified digital platform. From emergency coordination
            and hospital connectivity to blood donation and medicine
            discovery, our goal is to make healthcare easier to access
            and coordinate.
          </p>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="bg-slate-50 px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-blue-600">
              What We Offer
            </p>
            <h2 className="mt-3 text-4xl font-extrabold text-slate-900">
              Our Healthcare Services
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-slate-600">
              Multiple healthcare services, connected through one platform.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div
                key={service.title}
                className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl transition group-hover:bg-blue-100">
                  {service.icon}
                </div>
                <h3 className="mt-6 text-xl font-bold text-slate-900">
                  {service.title}
                </h3>
                <p className="mt-3 leading-7 text-slate-600">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Login Portals */}
      <section id="login" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-blue-600">
              Access Your Portal
            </p>
            <h2 className="mt-3 text-4xl font-extrabold text-slate-900">
              Choose Your Login
            </h2>
            <p className="mt-4 text-slate-600">
              Select your portal to access the Jeevanta platform.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-3">
            {loginOptions.map((option) => (
              <div
                key={option.title}
                className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition hover:-translate-y-2 hover:shadow-xl"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-4xl">
                  {option.icon}
                </div>

                <p className="mt-7 text-xs font-extrabold tracking-widest text-blue-600">
                  {option.role}
                </p>

                <h3 className="mt-2 text-2xl font-extrabold text-slate-900">
                  {option.title}
                </h3>

                <p className="mt-4 min-h-20 leading-7 text-slate-600">
                  {option.description}
                </p>

                <a
                  href={`/login?role=${option.color === "blue" ? "user" : option.color}`}
                  className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-4 font-bold text-white transition hover:bg-blue-700"
                >
                  Continue to Login →
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 px-6 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">
          <div>
            <h2 className="text-3xl font-extrabold">
              Jeevanta<span className="text-red-500">.</span>
            </h2>
            <p className="mt-4 max-w-sm leading-7 text-slate-400">
              Technology that connects lives. Building a more connected
              healthcare ecosystem.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick Links</h3>
            <div className="mt-4 flex flex-col gap-3 text-slate-400">
              <a href="#home" className="hover:text-white">Home</a>
              <a href="#about" className="hover:text-white">About Us</a>
              <a href="#services" className="hover:text-white">Services</a>
              <a href="#login" className="hover:text-white">Login</a>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Our Mission</h3>
            <p className="mt-4 leading-7 text-slate-400">
              Connecting patients, hospitals, ambulances and donors
              through accessible healthcare technology.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-slate-800 pt-6 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} Jeevanta. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
