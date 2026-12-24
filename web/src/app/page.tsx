import Link from "next/link";
import { ArrowRight, PhoneCall, ShieldCheck, Lock, Network, Clock, Siren } from "lucide-react";
import Navbar from "@/components/Navbar";
import BrandMark from "@/components/BrandMark";
import SafeImage from "@/components/SafeImage";
import ContactForm from "@/components/ContactForm";
import {
  demoStatistics,
  howItWorksSteps,
  landingNavLinks,
  landingServices,
  whyChooseItems,
} from "@/data/landing";

const whyIcons = [Lock, Network, Clock, Siren];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-800">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#0F4C81] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section
          id="home"
          aria-labelledby="hero-heading"
          className="border-b border-slate-200 bg-gradient-to-b from-slate-50/70 to-white"
        >
          <div className="mx-auto grid max-w-7xl items-stretch gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#0F4C81]">
                One Request · Connected Healthcare
              </p>

              <h1
                id="hero-heading"
                className="mt-4 text-[clamp(2.25rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-slate-900 [text-wrap:balance]"
              >
                Healthcare That Connects Lives.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                Access hospitals, emergency ambulance services, medical reports
                and healthcare assistance through one connected platform.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/get-started"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#0F4C81] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0B3A63] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C81] focus-visible:ring-offset-2"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#services"
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C81] focus-visible:ring-offset-2"
                >
                  Explore Services
                </a>
              </div>

              <div className="mt-8 flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F4C81]" aria-hidden="true" />
                <span>
                  Tagline: &ldquo;Technology That Connects Lives.&rdquo; · Built for patients, hospitals, and ambulance teams
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:min-h-[380px] lg:min-h-[440px]">
                <SafeImage
                  src="/images/hero-healthcare-team.jpg"
                  alt="Doctor and care coordinator reviewing patient notes inside a bright modern hospital atrium"
                  className="h-full w-full object-cover"
                  fallbackLabel="Jeevanta Connected Healthcare"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-6 pb-5 pt-16 text-white">
                  <p className="text-sm font-medium text-white">
                    Coordinated care across patients, hospitals, and emergency responders
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Healthcare Statistics (clearly labelled demo figures) */}
          <div className="border-t border-slate-200 bg-white">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="mb-4 flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <p className="text-xs font-medium text-slate-500">
                  Platform overview · Illustrative demo figures during development
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8">
                {demoStatistics.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col border-t border-slate-100 pt-4 first:border-t-0 first:pt-0 sm:border-t-0 sm:pt-0"
                  >
                    <dt className="order-2 mt-1 text-sm font-medium text-slate-800">
                      {stat.label}
                    </dt>
                    <dd className="order-1 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                      {stat.value}
                    </dd>
                    <span className="order-3 mt-0.5 text-xs text-slate-500">
                      {stat.context}
                    </span>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* About Us */}
        <section
          id="about"
          aria-labelledby="about-heading"
          className="px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#0F4C81]">About Jeevanta</p>
              <h2
                id="about-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]"
              >
                One unified healthcare network instead of fragmented silos.
              </h2>
            </div>
            <div className="space-y-4 text-base leading-7 text-slate-600 lg:col-span-7">
              <p>
                In critical moments, patients and families should not have to search
                across disconnected phone numbers, folders, and clinic portals.
                Jeevanta brings everyday hospital care and urgent ambulance dispatch
                into one clear, coordinated workspace.
              </p>
              <p>
                Designed around strict role boundaries — Patient, Hospital, and
                Ambulance — each portal presents only the workflows, records, and
                actions that role needs to deliver timely care.
              </p>
            </div>
          </div>
        </section>

        {/* Our Services (Asymmetric Bento Grid) */}
        <section
          id="services"
          aria-labelledby="services-heading"
          className="border-y border-slate-200 bg-slate-50 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#0F4C81]">Our Services</p>
              <h2
                id="services-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              >
                Seven integrated healthcare capabilities.
              </h2>
              <p className="mt-3 text-base leading-7 text-slate-600">
                Built to support routine care, diagnostic record management, blood
                and organ donation awareness, and emergency response.
              </p>
            </div>

            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {landingServices.map((service) =>
                service.featured ? (
                  <article
                    key={service.number}
                    className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white md:col-span-2 sm:grid-cols-12"
                  >
                    <div className="flex flex-col justify-between p-6 sm:col-span-7 sm:p-8">
                      <div>
                        <p className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                          {service.number}
                        </p>
                        <h3 className="mt-2 text-xl font-semibold text-slate-900">
                          {service.title}
                        </h3>
                        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
                          {service.description}
                        </p>
                      </div>
                      <Link
                        href="/get-started"
                        className="mt-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#0F4C81] hover:underline"
                      >
                        Access via Portal
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="min-h-[200px] bg-slate-100 sm:col-span-5">
                      <SafeImage
                        src={service.imageSrc}
                        alt={service.imageAlt}
                        className="h-full w-full object-cover"
                        fallbackLabel={service.title}
                      />
                    </div>
                  </article>
                ) : (
                  <article
                    key={service.number}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-colors duration-150 hover:border-slate-300 sm:p-7"
                  >
                    <div>
                      <p className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                        {service.number}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-slate-900">
                        {service.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-6 text-slate-600">
                        {service.description}
                      </p>
                    </div>
                  </article>
                )
              )}
            </div>
          </div>
        </section>

        {/* How Jeevanta Works */}
        <section
          id="how-it-works"
          aria-labelledby="how-heading"
          className="px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#0F4C81]">How It Works</p>
              <h2
                id="how-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              >
                Connected care in three clear steps.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {howItWorksSteps.map((item) => (
                <div
                  key={item.step}
                  className="border-t border-slate-200 pt-6"
                >
                  <p className="font-mono text-2xl font-semibold text-[#0F4C81] tabular-nums">
                    {item.step}
                  </p>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Jeevanta */}
        <section
          aria-labelledby="why-heading"
          className="border-t border-slate-200 bg-slate-50 px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#0F4C81]">Why Choose Jeevanta</p>
              <h2
                id="why-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              >
                Engineered for trust, clarity, and urgent readiness.
              </h2>
            </div>

            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {whyChooseItems.map((item, idx) => {
                const Icon = whyIcons[idx] ?? ShieldCheck;
                return (
                  <div key={item.title} className="flex flex-col">
                    <Icon
                      className="h-5 w-5 text-[#0F4C81]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Emergency Response Highlight */}
        <section
          id="emergency"
          aria-labelledby="emergency-heading"
          className="relative overflow-hidden bg-slate-950 text-white"
        >
          <SafeImage
            src="/images/emergency-response.jpg"
            alt="Paramedics and hospital team coordinating at an ambulance bay at dusk"
            className="absolute inset-0 h-full w-full object-cover opacity-45"
            fallbackLabel="Emergency Response Coordination"
          />
          <div className="relative bg-gradient-to-r from-slate-950/92 via-slate-950/80 to-slate-950/55 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-red-400">
                  Emergency Response
                </p>
                <h2
                  id="emergency-heading"
                  className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]"
                >
                  When every second matters, launch SOS from one screen.
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-200">
                  Confirm your request with a five-second safety countdown, share
                  live GPS coordinates when permission is granted, notify
                  participating hospitals, and track ambulance dispatch status.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
                <Link
                  href="/login?role=patient"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  <Siren className="h-4 w-4" aria-hidden="true" />
                  Open Emergency SOS
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#0F4C81]">Contact</p>
              <h2
                id="contact-heading"
                className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
              >
                Reach the Jeevanta team.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Questions about hospital onboarding, ambulance coordination, or
                patient access? Send us a note and we will review it promptly.
              </p>

              <dl className="mt-8 space-y-4 border-t border-slate-200 pt-6 text-sm">
                <div className="flex items-center gap-3 text-slate-700">
                  <PhoneCall className="h-4 w-4 text-[#0F4C81]" aria-hidden="true" />
                  <dt className="sr-only">Emergency notice</dt>
                  <dd>
                    For immediate life-threatening emergencies, always call your
                    local emergency helpline first.
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-900">Contact Email</dt>
                  <dd className="mt-0.5 text-slate-600">support@jeevanta.org (placeholder)</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-900">Platform Architecture</dt>
                  <dd className="mt-0.5 text-slate-600">
                    Next.js Web · FastAPI Backend · PostgreSQL + PostGIS · Firebase Auth
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 px-4 py-12 text-slate-300 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex">
              <BrandMark light />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">
              Technology That Connects Lives. Unified healthcare and emergency
              response ecosystem.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <h2 className="text-sm font-semibold text-white">Navigation</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {landingNavLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="hover:text-white transition-colors">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold text-white">Portals</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/login?role=patient" className="hover:text-white transition-colors">
                  Patient / User Portal
                </Link>
              </li>
              <li>
                <Link href="/login?role=hospital" className="hover:text-white transition-colors">
                  Hospital Portal
                </Link>
              </li>
              <li>
                <Link href="/login?role=ambulance" className="hover:text-white transition-colors">
                  Ambulance Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">Legal</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Jeevanta. All rights reserved.</p>
          <p>Development preview build</p>
        </div>
      </footer>
    </div>
  );
}
