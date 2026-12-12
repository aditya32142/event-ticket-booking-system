import { apiRequest } from './client';
import type { CategoryDTO } from './types';

export interface SaveCategoryPayload {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export function listPublicCategories(): Promise<CategoryDTO[]> {
  return apiRequest<CategoryDTO[]>('/categories');
}

export function listAdminCategories(): Promise<CategoryDTO[]> {
  return apiRequest<CategoryDTO[]>('/categories/admin');
}

export function createCategory(payload: SaveCategoryPayload): Promise<CategoryDTO> {
  return apiRequest<CategoryDTO>('/categories', { method: 'POST', body: payload });
}

export function updateCategory(id: string, payload: SaveCategoryPayload): Promise<CategoryDTO> {
  return apiRequest<CategoryDTO>(`/categories/${id}`, { method: 'PUT', body: payload });
}

export function setCategoryStatus(id: string, isActive: boolean): Promise<CategoryDTO> {
  return apiRequest<CategoryDTO>(`/categories/${id}/status`, {
    method: 'PATCH',
    body: { isActive },
  });
}

export function deleteCategory(id: string, reassignTo?: string): Promise<void> {
  const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
  return apiRequest<void>(`/categories/${id}${qs}`, { method: 'DELETE' });
}
