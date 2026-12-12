import { useQuery } from '@tanstack/react-query';
import { listPublicCategories } from '../../api/categoriesApi';
import type { CategoryDTO } from '../../api/types';

export const FALLBACK_CATEGORIES: CategoryDTO[] = [
  {
    id: 'fallback-concert',
    name: 'Concert',
    slug: 'concert',
    description: 'Arena tours, indie nights & festivals',
    imageUrl: '/images/events/concert-2.webp',
    isActive: true,
    sortOrder: 1,
    eventCount: 0,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'fallback-conference',
    name: 'Conference',
    slug: 'conference',
    description: 'Tech summits, keynotes & workshops',
    imageUrl: '/images/events/conference-1.webp',
    isActive: true,
    sortOrder: 2,
    eventCount: 0,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'fallback-sports',
    name: 'Sports',
    slug: 'sports',
    description: 'Championship finals & stadium matches',
    imageUrl: '/images/events/sports-3.webp',
    isActive: true,
    sortOrder: 3,
    eventCount: 0,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'fallback-theatre',
    name: 'Theatre',
    slug: 'theatre',
    description: 'Stage plays, symphony & performing arts',
    imageUrl: '/images/events/theatre-2.webp',
    isActive: true,
    sortOrder: 4,
    eventCount: 0,
    createdAt: '',
    updatedAt: '',
  },
];

export function useCategories() {
  const query = useQuery({
    queryKey: ['categories', 'public'],
    queryFn: listPublicCategories,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    ...query,
    categories: query.data && query.data.length > 0 ? query.data : FALLBACK_CATEGORIES,
  };
}
