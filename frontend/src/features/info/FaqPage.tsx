import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/Footer';
import { PortalLayout } from '../../components/PortalLayout';
import { PublicNavbar } from '../../components/PublicNavbar';
import { useAuth } from '../auth/AuthContext';

type FaqCategory = 'all' | 'bookings' | 'tickets' | 'account' | 'following';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'all'>;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-instant-confirmation',
    category: 'bookings',
    question: 'How does seat availability stay accurate when many people book at once?',
    answer:
      'Every reservation checks remaining seats and updates capacity in a single atomic operation. If only one ticket remains and multiple users click Book simultaneously, only one booking succeeds and remaining requests immediately receive a sold-out notice.',
  },
  {
    id: 'faq-sold-out-started',
    category: 'bookings',
    question: 'Why is the Book button disabled on certain events?',
    answer:
      'Events automatically mark booking unavailable with "Sold out" when zero seats remain, and "Started" once the scheduled local event time has already arrived.',
  },
  {
    id: 'faq-cancel-policy',
    category: 'bookings',
    question: 'Can I cancel a booking and return my seats?',
    answer:
      'Yes. Open My Bookings from the portal sidebar, choose any confirmed upcoming reservation, and click Cancel booking. Your seats return to public availability immediately. Bookings cannot be cancelled once the event start time has passed.',
  },
  {
    id: 'faq-qr-pass',
    category: 'tickets',
    question: 'How do I view my digital QR ticket pass or download a PDF?',
    answer:
      'Every confirmed booking includes a unique ETX ticket code. On My Bookings, click QR Pass to display your scannable entry pass on your device or click Download PDF to save a printable pass.',
  },
  {
    id: 'faq-price-locked',
    category: 'tickets',
    question: 'Does changing an event price later affect my existing booking?',
    answer:
      'No. Your confirmed booking stores the exact per-ticket price and total charged at the moment your reservation succeeded.',
  },
  {
    id: 'faq-follow-events',
    category: 'following',
    question: 'What happens when I follow an event or organizer?',
    answer:
      'Following an event or organizer lets you filter with Followed Only on Explore Events and automatically sends you in-app notifications whenever an organizer updates the schedule, venue, pricing, or adds extra seats.',
  },
  {
    id: 'faq-notifications',
    category: 'following',
    question: 'Where do booking and event notifications appear?',
    answer:
      'Click the notification bell in the top portal navigation bar to see recent booking confirmations, cancellations, and followed-event updates, and mark individual alerts or all alerts as read.',
  },
  {
    id: 'faq-password-reset',
    category: 'account',
    question: 'How do I recover my account if I forget my password?',
    answer:
      'Click Forgot password on the Sign In screen and enter your registered email address. If email recovery is enabled, you will receive a time-limited reset link valid for 30 minutes.',
  },
  {
    id: 'faq-google-signin',
    category: 'account',
    question: 'Can I sign in or register with my Google account?',
    answer:
      'Yes, when Google Sign-In is configured on the deployment, Continue with Google appears on both the Sign In and Registration pages and automatically links your verified email.',
  },
  {
    id: 'faq-session-duration',
    category: 'account',
    question: 'How long does my login session stay active?',
    answer:
      'Your signed session persists across browser refreshes and tabs for up to 24 hours unless you click Logout.',
  },
];

const CATEGORY_LABELS: Array<{ value: FaqCategory; label: string }> = [
  { value: 'all', label: 'All topics' },
  { value: 'bookings', label: 'Bookings & Seats' },
  { value: 'tickets', label: 'Tickets & QR Passes' },
  { value: 'following', label: 'Following & Alerts' },
  { value: 'account', label: 'Account & Security' },
];

export function FaqPage() {
  const { user } = useAuth();
  const [category, setCategory] = useState<FaqCategory>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]!.id);

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.question.toLowerCase().includes(q) && !item.answer.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, query]);

  const content = (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-white via-violet-50/45 to-indigo-50/75 p-6 sm:p-8 shadow-xs">
        <span className="inline-flex rounded-full bg-violet-100 border border-violet-200 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-violet-700 mb-3">
          Frequently Asked Questions
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Everything You Need to Know About Eventix
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
          Quick answers on instant bookings, digital QR &amp; PDF tickets, event following, and account access.
        </p>

        <div className="mt-5 flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            aria-label="Search FAQs"
            placeholder="Search questions (e.g. cancel, QR pass, password)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <Link
            to="/info/support"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
          >
            Contact Support
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="FAQ topic filters">
        {CATEGORY_LABELS.map((tab) => {
          const active = category === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setCategory(tab.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-violet-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">No questions match your search.</p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
            }}
            className="mt-3 text-xs font-semibold text-violet-700 hover:text-violet-800 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-slate-900">
                    {item.question}
                  </span>
                  <span
                    className={`shrink-0 inline-flex h-7 w-7 items-center justify-center rounded-full border text-sm font-bold transition-transform ${
                      isOpen
                        ? 'bg-violet-600 border-violet-600 text-white rotate-180'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                    aria-hidden="true"
                  >
                    ▾
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (user) {
    return <PortalLayout>{content}</PortalLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-10">{content}</main>
      <Footer />
    </div>
  );
}
