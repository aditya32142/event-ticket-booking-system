import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { EventCategory } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Footer } from '../../components/Footer';
import { HeroCarousel } from '../../components/HeroCarousel';
import { PublicNavbar } from '../../components/PublicNavbar';
import { assignUniqueEventMedia, getEventMedia } from '../../lib/eventMedia';
import { formatInr } from '../../lib/money';
import { useCategories } from '../categories/useCategories';

interface ShowcaseEventPreview {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateLabel: string;
  ticketPrice: number;
  highlightTag: string;
}

const PUBLIC_SHOWCASE_EVENTS: ShowcaseEventPreview[] = [
  {
    id: 'pub-1',
    code: 'CON-ROCK26',
    name: 'Midnight Symphony & Indie Rock Live',
    venue: 'JLN Outdoor Arena, New Delhi',
    category: 'concert',
    dateLabel: 'Next Week · 7:30 PM IST',
    ticketPrice: 1499,
    highlightTag: 'Selling fast',
  },
  {
    id: 'pub-2',
    code: 'TECH-SUM26',
    name: 'Cloud & Distributed Systems Summit',
    venue: 'BIEC Convention Centre, Bengaluru',
    category: 'conference',
    dateLabel: 'In 2 Weeks · 9:30 AM IST',
    ticketPrice: 2999,
    highlightTag: 'Featured Keynote',
  },
  {
    id: 'pub-3',
    code: 'SPT-FINALS',
    name: 'National Premier Cup Floodlit Final',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'sports',
    dateLabel: 'Upcoming Weekend · 7:00 PM IST',
    ticketPrice: 999,
    highlightTag: 'Championship',
  },
  {
    id: 'pub-4',
    code: 'THT-STAGE1',
    name: 'The Velvet Curtain: Grand Ensemble Night',
    venue: 'NCPA Jamshed Bhabha Theatre, Mumbai',
    category: 'theatre',
    dateLabel: 'Upcoming Friday · 8:00 PM IST',
    ticketPrice: 1250,
    highlightTag: 'Live Stage',
  },
  {
    id: 'pub-5',
    code: 'CON-FEST9',
    name: 'Neon Horizon Electronic & Folk Festival',
    venue: 'Jayamahal Palace Grounds, Bengaluru',
    category: 'concert',
    dateLabel: 'This Month · 6:00 PM IST',
    ticketPrice: 1899,
    highlightTag: 'Open-Air Arena',
  },
  {
    id: 'pub-6',
    code: 'TECH-AI26',
    name: 'Applied AI Builders Forum & Expo',
    venue: 'HICC Novotel Complex, Hyderabad',
    category: 'conference',
    dateLabel: 'Next Month · 10:00 AM IST',
    ticketPrice: 2499,
    highlightTag: 'Workshops Included',
  },
];

const CATEGORY_TONE: Record<EventCategory, 'indigo' | 'sky' | 'emerald' | 'amber'> = {
  concert: 'indigo',
  conference: 'sky',
  sports: 'emerald',
  theatre: 'amber',
};

export function PublicHomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useCategories();
  const initialCat = (searchParams.get('category') as EventCategory | null) ?? '';
  const [selectedCategory, setSelectedCategory] = useState<'' | EventCategory>(
    ['concert', 'conference', 'sports', 'theatre'].includes(initialCat) ? initialCat : '',
  );
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && ['concert', 'conference', 'sports', 'theatre'].includes(paramCat)) {
      setSelectedCategory(paramCat as EventCategory);
    }
  }, [searchParams]);

  const filteredHighlights = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return PUBLIC_SHOWCASE_EVENTS.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.venue.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [selectedCategory, searchText]);

  const highlightMediaMap = useMemo(
    () => assignUniqueEventMedia(filteredHighlights),
    [filteredHighlights],
  );

  const chooseCategory = (category: '' | EventCategory) => {
    setSelectedCategory(category);
    if (category) {
      setSearchParams({ category });
    } else {
      setSearchParams({});
    }
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Promotional Carousel */}
        <section className="bg-gradient-to-b from-violet-50/70 via-white to-slate-50 pt-6 pb-8">
          <div className="mx-auto max-w-[1400px] px-3 sm:px-6">
            <HeroCarousel onSelectCategory={(cat) => chooseCategory(cat)} />
          </div>
        </section>

        {/* Event Categories Showcase */}
        <section id="categories" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
                Curated Experiences
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
                Browse by Category
              </h2>
            </div>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => chooseCategory('')}
                className="text-sm font-semibold text-violet-700 hover:text-violet-800 cursor-pointer self-start sm:self-auto"
              >
                Show all categories
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              const fallback = getEventMedia({ code: cat.slug, name: cat.name, category: cat.slug });
              const imgSrc = cat.imageUrl || fallback.src;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => chooseCategory(active ? '' : cat.slug)}
                  className={`group relative overflow-hidden rounded-2xl border text-left transition-all duration-200 cursor-pointer bg-white shadow-xs hover:shadow-md ${
                    active
                      ? 'border-violet-600 ring-2 ring-violet-500/30'
                      : 'border-slate-200 hover:border-violet-300'
                  }`}
                >
                  <div className={`relative h-32 w-full overflow-hidden bg-gradient-to-br ${fallback.gradient}`}>
                    <img
                      src={imgSrc}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
                    <span className="absolute bottom-3 left-4 text-lg font-extrabold text-white tracking-tight">
                      {cat.name}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600 truncate">
                      {cat.description ?? `Explore live ${cat.name.toLowerCase()} events`}
                    </span>
                    <span className="text-xs font-bold text-violet-700 shrink-0">
                      {active ? 'Selected' : 'Explore →'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Search & 3-Column Upcoming Events Grid */}
        <section id="events" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 pb-14 space-y-6">
          <div className="rounded-2xl border border-violet-200/70 bg-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                Upcoming Events Showcase
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Filter featured categories below or sign in to view live seat availability and lock tickets instantly.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72">
                <input
                  type="search"
                  aria-label="Search showcase events"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search events or cities..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
                />
                <svg
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all whitespace-nowrap"
              >
                Sign in for Live Seats
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHighlights.map((item) => {
              const media = highlightMediaMap.get(item.id)!;
              return (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:border-violet-200"
                >
                  <div>
                    <div className={`relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br ${media.gradient}`}>
                      <img
                        src={media.src}
                        alt={media.alt}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <Badge tone={CATEGORY_TONE[item.category]}>{item.category}</Badge>
                      </div>
                      <span className="absolute top-3 right-3 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
                        {item.highlightTag}
                      </span>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono font-semibold">{item.code}</span>
                        <span>{item.dateLabel}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 leading-snug">{item.name}</h3>
                      <p className="text-sm text-slate-600 line-clamp-1">{item.venue}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-500 block">Starting from</span>
                      <span className="text-base font-extrabold text-slate-900">
                        {formatInr(item.ticketPrice)}
                      </span>
                    </div>
                    <Link
                      to="/login"
                      className="inline-flex items-center rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 transition-colors"
                    >
                      Sign in to book
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
