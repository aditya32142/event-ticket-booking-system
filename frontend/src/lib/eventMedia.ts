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

export interface EventMediaItem {
  src: string;
  fallbackSrc?: string;
  gradient: string;
  alt: string;
}

export function optimizeCloudinaryUrl(url: string, width = 800): string {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url;
  }
  const afterUpload = url.split('/upload/')[1] ?? '';
  if (afterUpload.startsWith('f_auto') || afterUpload.includes('q_auto')) {
    return url;
  }
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-concerts',
    badge: 'Live Music Spotlight',
    title: 'Arena Tours & Midnight Indie Nights',
    subtitle: 'Instant seat booking with live availability. Discover live tours, acoustic sessions, and open-air festivals near you.',
    ctaLabel: 'Explore Concerts',
    category: 'concert',
    image: '/images/hero/concert-banner.webp',
    gradient: 'from-amber-950 via-slate-900 to-indigo-950',
  },
  {
    id: 'slide-conferences',
    badge: 'Tech & Leadership',
    title: 'Global Engineering & Design Summits',
    subtitle: 'Reserve keynote passes and hands-on workshops with real-time seat counts and clear pricing.',
    ctaLabel: 'Explore Conferences',
    category: 'conference',
    image: '/images/hero/conference-banner.webp',
    gradient: 'from-slate-900 via-indigo-950 to-slate-800',
  },
  {
    id: 'slide-sports',
    badge: 'Championship Series',
    title: 'Floodlit Stadium Finals & Derby Matches',
    subtitle: 'Pick exact ticket counts for your stand, see instant totals, and manage passes effortlessly.',
    ctaLabel: 'Explore Sports',
    category: 'sports',
    image: '/images/hero/sports-banner.webp',
    gradient: 'from-slate-950 via-emerald-950 to-slate-900',
  },
  {
    id: 'slide-theatre',
    badge: 'Stage & Performing Arts',
    title: 'Grand Theatre, Ballet & Live Stage',
    subtitle: 'Experience unforgettable live stage productions with flexible pre-show cancellation in My Bookings.',
    ctaLabel: 'Explore Theatre',
    category: 'theatre',
    image: '/images/hero/theatre-banner.webp',
    gradient: 'from-stone-950 via-rose-950 to-slate-900',
  },
];

export const CATEGORY_SHOWCASE: CategoryMeta[] = [
  {
    category: 'concert',
    label: 'Concerts',
    tagline: 'Arena tours, indie nights & festivals',
    image: '/images/events/concert-2.webp',
    gradient: 'from-slate-800 to-indigo-900',
  },
  {
    category: 'conference',
    label: 'Conferences',
    tagline: 'Tech summits, keynotes & workshops',
    image: '/images/events/conference-1.webp',
    gradient: 'from-slate-800 to-sky-900',
  },
  {
    category: 'sports',
    label: 'Sports',
    tagline: 'Championship finals & stadium matches',
    image: '/images/events/sports-3.webp',
    gradient: 'from-emerald-800 to-slate-900',
  },
  {
    category: 'theatre',
    label: 'Theatre',
    tagline: 'Stage plays, symphony & performing arts',
    image: '/images/events/theatre-2.webp',
    gradient: 'from-stone-800 to-rose-950',
  },
];

const EVENT_IMAGE_POOL: Record<EventCategory, string[]> = {
  concert: [
    '/images/events/concert-1.webp',
    '/images/events/concert-2.webp',
    '/images/events/concert-3.webp',
    '/images/events/concert-4.webp',
  ],
  conference: [
    '/images/events/conference-1.webp',
    '/images/events/conference-2.webp',
    '/images/events/conference-3.webp',
    '/images/events/conference-4.webp',
  ],
  sports: [
    '/images/events/sports-1.webp',
    '/images/events/sports-2.webp',
    '/images/events/sports-3.webp',
    '/images/events/sports-4.webp',
  ],
  theatre: [
    '/images/events/theatre-1.webp',
    '/images/events/theatre-2.webp',
    '/images/events/theatre-3.webp',
    '/images/events/theatre-4.webp',
  ],
};

const CATEGORY_GRADIENTS: Record<EventCategory, string> = {
  concert: 'from-slate-900 via-slate-800 to-indigo-950',
  conference: 'from-slate-900 via-blue-950 to-slate-800',
  sports: 'from-slate-900 via-emerald-950 to-slate-800',
  theatre: 'from-stone-900 via-rose-950 to-slate-900',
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
  imageUrl?: string | null;
}): EventMediaItem {
  const pool = EVENT_IMAGE_POOL[event.category] ?? EVENT_IMAGE_POOL.concert;
  const seed = `${event.code ?? ''}:${event.id ?? ''}:${event.name ?? ''}`;
  const fallbackSrc = pool[stableIndex(seed, pool.length)] ?? pool[0]!;
  if (event.imageUrl) {
    return {
      src: optimizeCloudinaryUrl(event.imageUrl, 800),
      fallbackSrc,
      gradient: CATEGORY_GRADIENTS[event.category] ?? CATEGORY_GRADIENTS.concert,
      alt: `${event.name ?? event.category} (${event.category})`,
    };
  }
  return {
    src: fallbackSrc,
    gradient: CATEGORY_GRADIENTS[event.category] ?? CATEGORY_GRADIENTS.concert,
    alt: `${event.name ?? event.category} (${event.category})`,
  };
}

/**
 * Assigns distinct category-matched photos across a visible list of events so
 * adjacent cards in the same category avoid displaying duplicate imagery.
 */
export function assignUniqueEventMedia<
  T extends { id: string; code?: string; name?: string; category: EventCategory; imageUrl?: string | null },
>(items: T[]): Map<string, EventMediaItem> {
  const result = new Map<string, EventMediaItem>();
  const usedCounts = new Map<EventCategory, number>();

  for (const item of items) {
    const pool = EVENT_IMAGE_POOL[item.category] ?? EVENT_IMAGE_POOL.concert;
    const count = usedCounts.get(item.category) ?? 0;
    const baseOffset = stableIndex(`${item.code ?? ''}:${item.id}`, pool.length);
    const chosenIndex = (baseOffset + count) % pool.length;
    usedCounts.set(item.category, count + 1);
    const fallbackSrc = pool[chosenIndex] ?? pool[0]!;

    if (item.imageUrl) {
      result.set(item.id, {
        src: optimizeCloudinaryUrl(item.imageUrl, 800),
        fallbackSrc,
        gradient: CATEGORY_GRADIENTS[item.category] ?? CATEGORY_GRADIENTS.concert,
        alt: `${item.name ?? item.category} (${item.category})`,
      });
      continue;
    }

    result.set(item.id, {
      src: fallbackSrc,
      gradient: CATEGORY_GRADIENTS[item.category] ?? CATEGORY_GRADIENTS.concert,
      alt: `${item.name ?? item.category} (${item.category})`,
    });
  }

  return result;
}
