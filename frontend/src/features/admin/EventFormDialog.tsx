import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/client';
import { createEvent, updateEvent, uploadEventImage } from '../../api/eventsApi';
import type { EventCategory, EventDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { Select } from '../../components/Select';
import { useToast } from '../../components/Toast';
import { toDateTimeLocalValue } from '../../lib/dates';
import { getEventMedia } from '../../lib/eventMedia';
import { validateEventForm, type FieldErrors } from '../../lib/validators';
import { useCategories } from '../categories/useCategories';

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: EventDTO | null;
}

interface EventFormBodyProps {
  event: EventDTO | null;
  onSuccess: () => void;
  onCancel: () => void;
}

function EventFormBody({ event, onSuccess, onCancel }: EventFormBodyProps) {
  const isEdit = event !== null;
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { categories } = useCategories();

  const [code, setCode] = useState(event?.code ?? '');
  const [name, setName] = useState(event?.name ?? '');
  const [venue, setVenue] = useState(event?.venue ?? '');
  const [organizerName, setOrganizerName] = useState(event?.organizerName ?? 'Eventix Live');
  const [category, setCategory] = useState<EventCategory>(event?.category ?? 'concert');
  const [dateTimeLocal, setDateTimeLocal] = useState(
    event ? toDateTimeLocalValue(event.dateTime) : '',
  );
  const [ticketPrice, setTicketPrice] = useState(
    event ? String(event.ticketPrice) : '',
  );
  const [seatsAvailable, setSeatsAvailable] = useState('');
  const [totalSeats, setTotalSeats] = useState(event ? String(event.totalSeats) : '');
  const [imageUrl, setImageUrl] = useState(event?.imageUrl ?? '');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmedOrg = organizerName.trim();
      const trimmedImage = imageUrl.trim();
      const payload = {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        venue: venue.trim(),
        ...(trimmedOrg ? { organizerName: trimmedOrg } : {}),
        category,
        dateTime: new Date(dateTimeLocal).toISOString(),
        ticketPrice: Number(ticketPrice),
        ...(trimmedImage ? { imageUrl: trimmedImage } : isEdit ? { imageUrl: null } : {}),
      };

      if (isEdit && event) {
        const parsedCapacity = Number(totalSeats);
        return updateEvent(event.id, {
          ...payload,
          ...(Number.isInteger(parsedCapacity) ? { totalSeats: parsedCapacity } : {}),
        });
      }
      return createEvent({
        ...payload,
        seatsAvailable: Number(seatsAvailable),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showToast(isEdit ? 'Event updated successfully.' : 'Event created successfully.', 'success');
      onSuccess();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === 'EVENT_CODE_TAKEN') {
          setErrors((prev) => ({ ...prev, code: err.message }));
          return;
        }
        if (err.code === 'VALIDATION_ERROR' && err.details?.length) {
          const mapped: FieldErrors = {};
          for (const detail of err.details) {
            if (detail.field && !mapped[detail.field]) {
              mapped[detail.field === 'dateTime' ? 'dateTimeLocal' : detail.field] = detail.message;
            }
          }
          if (Object.keys(mapped).length > 0) {
            setErrors(mapped);
            return;
          }
        }
        setFormError(err.message);
        return;
      }
      setFormError('Unable to save event. Please try again.');
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const validationErrors = validateEventForm(
      { code, name, venue, category, dateTimeLocal, ticketPrice, seatsAvailable },
      !isEdit,
    );
    if (isEdit && event) {
      const bookedCount = event.totalSeats - event.seatsAvailable;
      const cap = Number(totalSeats);
      if (!Number.isInteger(cap) || cap < bookedCount) {
        validationErrors.totalSeats = `Capacity must be a whole number of at least ${bookedCount} (already booked).`;
      }
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    mutation.mutate();
  }

  function handleImageUpload(file: File | undefined) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type)) {
      setFormError('Please select a PNG, JPEG, WebP, or AVIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Please select an event image under 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setUploadingImage(true);
      setFormError(null);
      try {
        const uploaded = await uploadEventImage(reader.result, imageUrl.trim() || null);
        if (uploaded.imageUrl) {
          setImageUrl(uploaded.imageUrl);
        }
        if (uploaded.warning) {
          showToast(uploaded.warning, 'error');
        } else {
          showToast('Event image uploaded.');
        }
      } catch (err) {
        setFormError(
          err instanceof ApiError
            ? err.message
            : 'Unable to upload image right now; existing image preserved.',
        );
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  }

  const previewMedia = getEventMedia({
    code,
    name: name || 'Event preview',
    category,
    imageUrl: imageUrl.trim() || null,
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-2">
        <div className={`relative h-24 w-full overflow-hidden rounded-xl bg-gradient-to-br ${previewMedia.gradient}`}>
          <img
            src={previewMedia.src}
            alt=""
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/35 to-transparent flex items-end p-3">
            <span className="text-xs font-semibold text-white">
              {imageUrl.trim() ? 'Custom Event Picture' : 'Listing Theme Preview'} ·{' '}
              <span className="capitalize">{category}</span>
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-end">
          <Input
            label="Event image URL (optional)"
            placeholder="https://... or upload an image"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
              {uploadingImage ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                disabled={uploadingImage}
                className="sr-only"
                onChange={(e) => handleImageUpload(e.target.files?.[0])}
              />
            </label>
            {imageUrl.trim() && (
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Event code"
          placeholder="EV-SUMMIT"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          error={errors.code}
          maxLength={20}
        />
        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value as EventCategory)}
          error={errors.category}
        >
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      <Input
        label="Event name"
        placeholder="Annual Tech Summit"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        maxLength={150}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Venue"
          placeholder="Convention Center"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          error={errors.venue}
          maxLength={150}
        />
        <Input
          label="Organizer"
          placeholder="Eventix Live"
          value={organizerName}
          onChange={(e) => setOrganizerName(e.target.value)}
          maxLength={150}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Date & time"
          type="datetime-local"
          min={toDateTimeLocalValue(new Date().toISOString())}
          value={dateTimeLocal}
          onChange={(e) => setDateTimeLocal(e.target.value)}
          error={errors.dateTimeLocal}
        />
        <Input
          label="Ticket price (₹)"
          type="number"
          step="0.01"
          min="0"
          placeholder="499.00"
          value={ticketPrice}
          onChange={(e) => setTicketPrice(e.target.value)}
          error={errors.ticketPrice}
        />
      </div>

      {isEdit && event ? (
        <div className="space-y-1.5">
          <Input
            label="Total seat capacity"
            type="number"
            min={event.totalSeats - event.seatsAvailable}
            step="1"
            value={totalSeats}
            onChange={(e) => setTotalSeats(e.target.value)}
            error={errors.totalSeats}
          />
          <p className="text-xs text-slate-500">
            Already booked: {event.totalSeats - event.seatsAvailable} · Currently available:{' '}
            {event.seatsAvailable}
            {event.hasAssignedSeating
              ? ' · Seat layout adjusts automatically when capacity changes.'
              : ''}
          </p>
        </div>
      ) : (
        <Input
          label="Initial seats"
          type="number"
          min="0"
          step="1"
          placeholder="100"
          value={seatsAvailable}
          onChange={(e) => setSeatsAvailable(e.target.value)}
          error={errors.seatsAvailable}
        />
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
        >
          {formError}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {isEdit ? 'Save changes' : 'Create event'}
        </Button>
      </div>
    </form>
  );
}

export function EventFormDialog({ open, onOpenChange, event }: EventFormDialogProps) {
  const isEdit = event !== null;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit event · ${event.code}` : 'Create event'}
      description={
        isEdit
          ? 'Update event metadata. Existing seat capacity cannot be overwritten here.'
          : 'Schedule a new event with initial seat capacity.'
      }
    >
      {open && (
        <EventFormBody
          key={event?.id ?? 'create'}
          event={event}
          onSuccess={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </Modal>
  );
}
