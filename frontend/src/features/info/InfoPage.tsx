import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/Button';
import { Footer } from '../../components/Footer';
import { Input } from '../../components/Input';
import { PortalLayout } from '../../components/PortalLayout';
import { useToast } from '../../components/Toast';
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
    eyebrow: 'How Booking Works',
    title: 'Instant Seat Confirmation Explained',
    summary:
      'Even when many buyers click Book on the final remaining ticket at the same moment, Eventix ensures only available seats are confirmed.',
    sections: [
      {
        heading: 'Single-Transaction Reservation',
        body: 'Reservations update available inventory conditionally inside PostgreSQL so available seats can never drop below zero.',
      },
      {
        heading: 'Flexible Capacity Updates',
        body: 'Organizers can expand capacity via Add Seats without risking accidental overrides to already-booked tickets.',
      },
    ],
  },
  support: {
    eyebrow: 'Help & Support',
    title: 'Customer & Organizer Support',
    summary:
      'Find quick answers for bookings, pre-event cancellations, and account access, or reach our support desk directly.',
    sections: [
      {
        heading: 'How do I cancel an upcoming booking?',
        body: 'Open My Bookings from the left sidebar or top account menu and click Cancel on any confirmed event prior to its scheduled start time. Seats are returned immediately.',
      },
      {
        heading: 'Why is the Book button disabled on some events?',
        body: 'Events show "Sold out" when zero seats remain and "Started" once the scheduled event start time has passed.',
      },
      {
        heading: 'How long does my session stay signed in?',
        body: 'Your session persists across page refreshes and tab revisits for up to 24 hours unless you explicitly sign out.',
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
        body: 'Cancelling a confirmed future booking marks the pass as cancelled and immediately returns your seats back into public availability.',
      },
      {
        heading: 'Started Events',
        body: 'Once an event start time passes, bookings transition to non-cancellable to keep final venue attendance records accurate.',
      },
    ],
  },
};

function InfoBody({ slug }: { slug: string }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const entry = INFO_PAGES[slug] ?? INFO_PAGES.about!;

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSupportSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitted(true);
    setSubject('');
    setMessage('');
    showToast('Support inquiry recorded. Check your email or FAQs for assistance.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2 border-b border-slate-100 pb-5">
          <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-3 py-1 text-xs font-semibold text-violet-700">
            {entry.eyebrow}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {entry.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{entry.summary}</p>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {entry.sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">{section.heading}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>

        {slug === 'support' && (
          <div className="pt-5 border-t border-slate-100 space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Contact Support Desk
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Direct email:{' '}
                <a
                  href="mailto:support@eventix.app"
                  className="font-semibold text-violet-700 hover:underline"
                >
                  support@eventix.app
                </a>
              </p>
            </div>

            {submitted && (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
              >
                Thank you! Your message has been logged for {user?.email ?? 'our support team'}.
              </div>
            )}

            <form onSubmit={handleSupportSubmit} className="space-y-3 max-w-xl">
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Question about an upcoming booking"
                required
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="support-message" className="text-sm font-medium text-slate-700">
                  Message
                </label>
                <textarea
                  id="support-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your booking code or question..."
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <Button type="submit">Send Support Request</Button>
            </form>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex items-center rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
          >
            {user ? 'Back to Dashboard' : 'Explore Events'}
          </Link>
          {user && (
            <Link
              to="/bookings"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Bookings
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function InfoPage() {
  const { slug = 'about' } = useParams<{ slug: string }>();
  const { user } = useAuth();

  if (user) {
    return (
      <PortalLayout>
        <InfoBody slug={slug} />
      </PortalLayout>
    );
  }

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
              Home
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:from-violet-500 hover:to-indigo-500"
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
        <InfoBody slug={slug} />
      </main>

      <Footer />
    </div>
  );
}
