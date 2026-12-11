import { Link, useParams } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { Footer } from '../../components/Footer';
import { useAuth } from '../auth/AuthContext';

interface InfoEntry {
  eyebrow: string;
  title: string;
  summary: string;
  sections: Array<{ heading: string; body: string }>;
}

const INFO_PAGES: Record<string, InfoEntry> = {
  about: {
    eyebrow: 'About Eventix',
    title: 'Built for Live Moments Without Overbooking',
    summary:
      'Eventix connects audiences and event organizers with transparent seat inventory, local-timezone schedules, and reliable instant confirmation.',
    sections: [
      {
        heading: 'Our Platform',
        body: 'From arena concerts and engineering conferences to stadium finals and intimate theatre nights, every listing reflects live database inventory.',
      },
      {
        heading: 'Transparent Pricing',
        body: 'Each ticket displays clear per-seat pricing calculated in exact currency units, and your confirmed booking permanently preserves the price paid at checkout.',
      },
    ],
  },
  'how-it-works': {
    eyebrow: 'Concurrency & Trust',
    title: 'Atomic Seat Reservation Explained',
    summary:
      'Even when dozens of buyers click Book on the final remaining ticket at the same millisecond, Eventix guarantees zero overselling.',
    sections: [
      {
        heading: 'Single-Transaction Seat Lock',
        body: 'Reservations update available inventory conditionally inside PostgreSQL with database check constraints ensuring available seats never drop below zero.',
      },
      {
        heading: 'Fair Capacity Management',
        body: 'Administrators can expand capacity via Add Seats without risking accidental overrides to already-sold tickets.',
      },
    ],
  },
  support: {
    eyebrow: 'Help & Support',
    title: 'Customer & Organizer Assistance',
    summary:
      'Find answers on booking passes, pre-event cancellations, and managing live listings.',
    sections: [
      {
        heading: 'Managing Your Tickets',
        body: 'Visit My Bookings after signing in to check booking status, event times in your local timezone, or cancel eligible upcoming bookings.',
      },
      {
        heading: 'Need Help Signing In?',
        body: 'Sessions persist across refreshes for 24 hours. If your token expires, sign back in on the Login page to pick up right where you left off.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    summary:
      'Eventix collects only the minimum information required to manage authentication and ticket reservations.',
    sections: [
      {
        heading: 'Account Data',
        body: 'Your name, normalized email, and securely salted bcrypt password hash are used exclusively to authenticate sessions and attribute bookings.',
      },
      {
        heading: 'Session Storage',
        body: 'Signed JWT bearer tokens are persisted locally in your browser so your portal stays signed in across reloads until you log out or the token expires.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal',
    title: 'Terms of Use',
    summary:
      'Rules governing fair ticket booking, event scheduling, and platform usage on Eventix.',
    sections: [
      {
        heading: 'Ticket Availability',
        body: 'Bookings are confirmed strictly on a first-committed basis up to available event seat capacity prior to event start time.',
      },
      {
        heading: 'Organizer Responsibilities',
        body: 'Events must be scheduled strictly in the future and retain accurate venue, pricing, and capacity details.',
      },
    ],
  },
  'refund-policy': {
    eyebrow: 'Legal',
    title: 'Cancellation & Seat Return Policy',
    summary:
      'Confirmed bookings may be cancelled any time before the event start time directly from My Bookings.',
    sections: [
      {
        heading: 'Instant Seat Release',
        body: 'Cancelling a confirmed future booking atomically marks the pass as cancelled and immediately returns your seats back into public availability.',
      },
      {
        heading: 'Started Events',
        body: 'Once an event start time passes, bookings transition to non-cancellable to keep final venue attendance records accurate.',
      },
    ],
  },
};

export function InfoPage() {
  const { slug = 'about' } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const entry = INFO_PAGES[slug] ?? INFO_PAGES.about!;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 h-16">
          <BrandLogo to="/" />
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-sm font-semibold text-slate-700 hover:text-violet-700 px-3 py-2 rounded-lg"
            >
              {user ? 'Back to Portal' : 'Home'}
            </Link>
            {!user ? (
              <Link
                to="/login"
                className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:from-violet-500 hover:to-indigo-500"
              >
                Sign in
              </Link>
            ) : (
              <Link
                to="/account"
                className="rounded-xl bg-violet-50 px-3.5 py-2 text-sm font-semibold text-violet-700"
              >
                {user.name}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-xs space-y-8">
          <div className="space-y-3 border-b border-slate-100 pb-6">
            <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-3 py-1 text-xs font-semibold text-violet-700">
              {entry.eyebrow}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{entry.title}</h1>
            <p className="text-base text-slate-600 leading-relaxed">{entry.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {entry.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">{section.heading}</h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex items-center rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Explore Events
            </Link>
            <Link
              to="/info/support"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
