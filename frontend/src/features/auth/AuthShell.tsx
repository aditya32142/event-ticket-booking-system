import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Showcase Panel */}
      <aside className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-gradient-to-br from-[#130d2b] via-[#271859] to-indigo-800 p-10 text-white">
        <img
          src="/images/hero/concert-banner.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo to="/" dark subtitle="Event Booking Platform" />
          <Link
            to="/"
            className="text-xs font-semibold text-violet-200 hover:text-white transition-colors"
          >
            ← Back to Homepage
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <span className="inline-flex items-center rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-semibold text-violet-100">
            Zero-Oversell Live Ticketing
          </span>
          <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight">
            Discover live concerts, summits, sports, and theatre in seconds.
          </h2>
          <ul className="space-y-3 text-sm text-violet-100/90">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/40 text-xs font-bold">
                ✓
              </span>
              <span>Atomic real-time seat locks protect every reservation.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/40 text-xs font-bold">
                ✓
              </span>
              <span>Dedicated customer portal for upcoming passes and cancellations.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/40 text-xs font-bold">
                ✓
              </span>
              <span>Transparent pricing locked at booking time with local schedules.</span>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-violet-200/80">
          © {new Date().getFullYear()} Eventix Ticketing Platform
        </p>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="flex flex-col justify-center items-center px-4 py-10 sm:px-8">
        <div className="lg:hidden mb-6 flex items-center justify-between w-full max-w-md">
          <BrandLogo to="/" />
          <Link to="/" className="text-xs font-semibold text-violet-700 hover:text-violet-800">
            Homepage →
          </Link>
        </div>

        <div className="w-full max-w-md rounded-2xl bg-white p-7 sm:p-9 shadow-sm border border-slate-200/90">
          {children}
        </div>
      </main>
    </div>
  );
}
