import type { EventCategory } from '../api/types';

export interface HeroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  category: EventCategory;
  image: string;
  gradient: string;
}

export interface CategoryMeta {
  category: EventCategory;
  label: string;
  tagline: string;
  image: string;
  gradient: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-concerts',
    badge: 'Live Music Spotlight',
    title: 'Arena Tours & Midnight Indie Nights',
    subtitle: 'Instant seat lock with zero overselling. Discover live tours, acoustic sessions, and open-air festivals near you.',
    ctaLabel: 'Explore Concerts',
    category: 'concert',
    image: '/images/hero/concert-banner.jpg',
    gradient: 'from-violet-950 via-indigo-900 to-purple-800',
  },
  {
    id: 'slide-conferences',
    badge: 'Tech & Leadership',
    title: 'Global Engineering & Design Summits',
    subtitle: 'Reserve front-row keynote passes and hands-on workshops with real-time seat inventory and clear pricing.',
    ctaLabel: 'Explore Conferences',
    category: 'conference',
    image: '/images/hero/conference-banner.jpg',
    gradient: 'from-indigo-950 via-slate-900 to-indigo-800',
  },
  {
    id: 'slide-sports',
    badge: 'Championship Series',
    title: 'Floodlit Stadium Finals & Derby Matches',
    subtitle: 'Pick exact ticket counts for every stand, get transparent instant totals, and manage passes effortlessly.',
    ctaLabel: 'Explore Sports',
    category: 'sports',
    image: '/images/hero/sports-banner.jpg',
    gradient: 'from-slate-950 via-indigo-950 to-emerald-900',
  },
  {
    id: 'slide-theatre',
    badge: 'Stage & Performing Arts',
    title: 'Grand Theatre, Ballet & Comedy Specials',
    subtitle: 'Experience unforgettable live stage productions with flexible pre-show cancellation right from My Bookings.',
    ctaLabel: 'Explore Theatre',
    category: 'theatre',
    image: '/images/hero/theatre-banner.jpg',
    gradient: 'from-purple-950 via-fuchsia-950 to-indigo-900',
  },
];

export const CATEGORY_SHOWCASE: CategoryMeta[] = [
  {
    category: 'concert',
    label: 'Concerts',
    tagline: 'Arena tours, indie nights & festivals',
    image: '/images/events/concert-1.jpg',
    gradient: 'from-violet-600 to-indigo-700',
  },
  {
    category: 'conference',
    label: 'Conferences',
    tagline: 'Tech summits, keynotes & workshops',
    image: '/images/events/conference-1.jpg',
    gradient: 'from-indigo-600 to-sky-700',
  },
  {
    category: 'sports',
    label: 'Sports',
    tagline: 'Championship finals & stadium matches',
    image: '/images/events/sports-1.jpg',
    gradient: 'from-emerald-600 to-teal-700',
  },
  {
    category: 'theatre',
    label: 'Theatre',
    tagline: 'Stage plays, comedy & classical arts',
    image: '/images/events/theatre-1.jpg',
    gradient: 'from-purple-600 to-fuchsia-700',
  },
];

const EVENT_IMAGE_POOL: Record<EventCategory, string[]> = {
  concert: ['/images/events/concert-1.jpg', '/images/events/concert-2.jpg'],
  conference: ['/images/events/conference-1.jpg', '/images/events/conference-2.jpg'],
  sports: ['/images/events/sports-1.jpg', '/images/events/sports-2.jpg'],
  theatre: ['/images/events/theatre-1.jpg', '/images/events/theatre-2.jpg'],
};

const CATEGORY_GRADIENTS: Record<EventCategory, string> = {
  concert: 'from-violet-900 via-purple-800 to-indigo-900',
  conference: 'from-indigo-900 via-blue-900 to-slate-900',
  sports: 'from-slate-900 via-emerald-900 to-teal-900',
  theatre: 'from-purple-950 via-rose-950 to-indigo-900',
};

function stableIndex(seed: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return length > 0 ? hash % length : 0;
}

export function getEventMedia(event: {
  id?: string;
  code?: string;
  name?: string;
  category: EventCategory;
}): { src: string; gradient: string; alt: string } {
  const pool = EVENT_IMAGE_POOL[event.category] ?? EVENT_IMAGE_POOL.concert;
  const seed = `${event.code ?? ''}:${event.id ?? ''}:${event.name ?? ''}`;
  const src = pool[stableIndex(seed, pool.length)] ?? pool[0]!;
  return {
    src,
    gradient: CATEGORY_GRADIENTS[event.category] ?? CATEGORY_GRADIENTS.concert,
    alt: `${event.name ?? event.category} (${event.category})`,
  };
}
