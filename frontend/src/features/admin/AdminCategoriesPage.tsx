import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCategory,
  deleteCategory,
  listAdminCategories,
  setCategoryStatus,
  updateCategory,
} from '../../api/categoriesApi';
import { ApiError } from '../../api/client';
import { uploadEventImage } from '../../api/eventsApi';
import type { CategoryDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { CardSkeletonGrid } from '../../components/Skeleton';
import { useToast } from '../../components/Toast';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('10');
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryDTO | null>(null);
  const [reassignTo, setReassignTo] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories', 'admin'],
    queryFn: listAdminCategories,
  });

  const categories = categoriesQuery.data ?? [];

  function invalidateCategories() {
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
  }

  function openCreate() {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setIsActive(true);
    setSortOrder(String(categories.length + 1));
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(cat: CategoryDTO) {
    setEditing(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description ?? '');
    setImageUrl(cat.imageUrl ?? '');
    setIsActive(cat.isActive);
    setSortOrder(String(cat.sortOrder));
    setFormError(null);
    setFormOpen(true);
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        isActive,
        sortOrder: Number(sortOrder) || 0,
      };
      return editing ? updateCategory(editing.id, payload) : createCategory(payload);
    },
    onSuccess: (saved) => {
      invalidateCategories();
      showToast(`Category "${saved.name}" ${editing ? 'updated' : 'created'}.`);
      setFormOpen(false);
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save category.');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, nextActive }: { id: string; nextActive: boolean }) =>
      setCategoryStatus(id, nextActive),
    onSuccess: (updated) => {
      invalidateCategories();
      showToast(`"${updated.name}" is now ${updated.isActive ? 'active' : 'inactive'}.`);
    },
    onError: (err) => {
      showToast(err instanceof ApiError ? err.message : 'Unable to update status.', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, targetSlug }: { id: string; targetSlug?: string }) =>
      deleteCategory(id, targetSlug),
    onSuccess: () => {
      invalidateCategories();
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast('Category deleted.');
      setDeleteTarget(null);
      setReassignTo('');
      setDeleteError(null);
    },
    onError: (err) => {
      setDeleteError(err instanceof ApiError ? err.message : 'Unable to delete category.');
    },
  });

  function handleUpload(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type)) {
      setFormError('Please select a PNG, JPEG, WebP, or AVIF image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setUploading(true);
      setFormError(null);
      try {
        const res = await uploadEventImage(reader.result, imageUrl.trim() || null);
        if (res.imageUrl) setImageUrl(res.imageUrl);
        if (res.warning) showToast(res.warning, 'error');
        else showToast('Category artwork uploaded.');
      } catch (err) {
        setFormError(err instanceof ApiError ? err.message : 'Upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSaveSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }
    setFormError(null);
    saveMutation.mutate();
  }

  const reassignOptions = categories.filter((c) => c.id !== deleteTarget?.id);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="inline-flex rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 mb-2">
            Admin Management
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">Category Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, edit, activate, or retire event categories across Eventix in real time.
          </p>
        </div>
        <Button onClick={openCreate}>+ Create Category</Button>
      </div>

      {categoriesQuery.isLoading && <CardSkeletonGrid />}

      {categoriesQuery.isError && (
        <ErrorState
          message="Unable to load categories."
          onRetry={() => void categoriesQuery.refetch()}
        />
      )}

      {categoriesQuery.isSuccess && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Category</th>
                <th className="px-4 py-3 font-bold">Slug</th>
                <th className="px-4 py-3 font-bold">Events</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 border border-slate-200">
                        {cat.imageUrl ? (
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                            {cat.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-slate-500 truncate max-w-xs">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{cat.slug}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{cat.eventCount}</td>
                  <td className="px-4 py-3">
                    <Badge tone={cat.isActive ? 'emerald' : 'slate'}>
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        className="px-2.5 py-1.5 text-xs"
                        onClick={() => openEdit(cat)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="px-2.5 py-1.5 text-xs"
                        disabled={toggleMutation.isPending}
                        onClick={() =>
                          toggleMutation.mutate({ id: cat.id, nextActive: !cat.isActive })
                        }
                      >
                        {cat.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        className="px-2.5 py-1.5 text-xs"
                        onClick={() => {
                          setDeleteTarget(cat);
                          setReassignTo(
                            categories.find((c) => c.id !== cat.id && c.isActive)?.slug ?? '',
                          );
                          setDeleteError(null);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Category Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? `Edit Category · ${editing.name}` : 'Create Category'}
        description="Active categories appear automatically in the customer navbar, Explore filters, and event forms."
      >
        <form onSubmit={handleSaveSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Category name"
              placeholder="Comedy"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Slug (optional)"
              placeholder="comedy"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
            />
          </div>

          <Input
            label="Description (optional)"
            placeholder="Stand-up comedy, live comedy shows and entertainment."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
            <Input
              label="Artwork URL (optional)"
              placeholder="https://... or /images/categories/comedy.webp"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
            <label className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              {uploading ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                disabled={uploading}
                className="sr-only"
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <Input
              label="Sort order"
              type="number"
              min="0"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 mt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
              <span>Active (visible to customers)</span>
            </label>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="danger" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMutation.isPending || uploading}>
              {saveMutation.isPending ? 'Saving...' : editing ? 'Save changes' : 'Create category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete / Reassign Modal */}
      <Modal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete Category · ${deleteTarget?.name ?? ''}`}
        description={
          deleteTarget && deleteTarget.eventCount > 0
            ? `${deleteTarget.eventCount} event(s) currently use this category. Select a target category to reassign them safely before deleting.`
            : 'Are you sure you want to permanently delete this unused category?'
        }
      >
        <div className="space-y-4">
          {deleteTarget && deleteTarget.eventCount > 0 && (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
              <span>Reassign events to</span>
              <select
                value={reassignTo}
                onChange={(e) => setReassignTo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {reassignOptions.map((opt) => (
                  <option key={opt.id} value={opt.slug}>
                    {opt.name} ({opt.slug})
                  </option>
                ))}
              </select>
            </label>
          )}

          {deleteError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              {deleteError}
            </div>
          )}

          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (!deleteTarget) return;
                deleteMutation.mutate({
                  id: deleteTarget.id,
                  targetSlug: deleteTarget.eventCount > 0 ? reassignTo : undefined,
                });
              }}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Confirm Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
