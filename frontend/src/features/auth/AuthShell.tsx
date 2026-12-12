import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50">
      {/* Left Brand Showcase Panel */}
      <aside className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white">
        <img
          src="/images/hero/concert-banner.webp"
          alt="Live concert stage lighting and audience"
          width={1400}
          height={933}
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/60"
        />
        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo to="/" dark subtitle="Event Booking Platform" />
          <Link
            to="/"
            className="rounded-full bg-slate-950/50 backdrop-blur-sm border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-slate-950/75 hover:text-white transition-colors"
          >
            ← Back to Homepage
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-600/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
            Live Events &amp; Instant Passes
          </span>
          <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.15] text-white drop-shadow-sm">
            Discover live concerts, summits, sports, and theatre in seconds.
          </h2>
          <ul className="space-y-3.5 text-sm text-slate-100">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white shadow-xs">
                ✓
              </span>
              <span>Live seat availability updates as tickets are reserved.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white shadow-xs">
                ✓
              </span>
              <span>Dedicated customer portal for upcoming passes and cancellations.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white shadow-xs">
                ✓
              </span>
              <span>Transparent pricing locked at booking time with local schedules.</span>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-300/85">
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
