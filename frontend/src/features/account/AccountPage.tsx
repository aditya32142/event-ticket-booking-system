import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { updateMyProfile } from '../../api/authApi';
import { listMyBookings } from '../../api/bookingsApi';
import { ApiError } from '../../api/client';
import { listUpcomingEvents } from '../../api/eventsApi';
import { listMyFollows } from '../../api/followsApi';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useToast } from '../../components/Toast';
import { getDisplayName } from '../../lib/displayName';
import { formatInrNumeric } from '../../lib/money';
import { useAuth } from '../auth/AuthContext';

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,30}$/;

function readAndResizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl.startsWith('data:image/')) {
        reject(new Error('Please select a valid PNG, JPEG, WebP, or GIF image.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AccountPage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();

  const [usernameDraft, setUsernameDraft] = useState(user?.username ?? '');
  const [avatarDraft, setAvatarDraft] = useState<string | null>(user?.avatarUrl ?? null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: listMyBookings,
  });

  const eventsQuery = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: listUpcomingEvents,
  });

  const followsQuery = useQuery({
    queryKey: ['follows'],
    queryFn: listMyFollows,
    enabled: Boolean(user),
  });

  const profileMutation = useMutation({
    mutationFn: updateMyProfile,
    onSuccess: (data) => {
      updateUser(data.user);
      setUsernameDraft(data.user.username ?? '');
      setAvatarDraft(data.user.avatarUrl ?? null);
      setUsernameError(null);
      setProfileError(null);
      showToast('Profile settings saved.', 'success');
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.code === 'USERNAME_TAKEN') {
          setUsernameError(err.message);
          return;
        }
        if (err.code === 'VALIDATION_ERROR' && err.details?.[0]?.field === 'username') {
          setUsernameError(err.details[0].message);
          return;
        }
        setProfileError(err.message);
        return;
      }
      setProfileError('Unable to save profile changes right now.');
    },
  });

  const bookings = bookingsQuery.data ?? [];
  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const upcomingEventsCount = eventsQuery.data?.length ?? 0;
  const followedCount =
    (followsQuery.data?.eventIds.length ?? 0) + (followsQuery.data?.organizers.length ?? 0);

  const displayName = getDisplayName(user);
  const initials = (user?.name ?? 'User')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  async function handleAvatarFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileError(null);
    if (!file.type.startsWith('image/')) {
      setProfileError('Please choose an image file (PNG, JPEG, WebP, or GIF).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileError('Please choose an image smaller than 2 MB.');
      return;
    }
    try {
      const dataUrl = await readAndResizeAvatar(file);
      setAvatarDraft(dataUrl);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  }

  function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    setUsernameError(null);
    setProfileError(null);

    const trimmed = usernameDraft.trim();
    if (trimmed && !USERNAME_RE.test(trimmed)) {
      setUsernameError('Username must be 3–30 characters (letters, numbers, _, ., -)');
      return;
    }

    profileMutation.mutate({
      username: trimmed || null,
      avatarUrl: avatarDraft,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Customize your avatar and optional username, and review your account summary.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/explore"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:from-violet-500 hover:to-indigo-500 transition-all"
          >
            Explore Events
          </Link>
          <Link
            to="/bookings"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            My Bookings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Profile Card + Editable Avatar & Optional Username */}
        <section
          aria-label="Account profile details"
          className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="bg-gradient-to-r from-white via-violet-50/55 to-indigo-50/75 border-b border-slate-100 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 text-xl font-extrabold text-white shadow-sm overflow-hidden">
                  {avatarDraft ? (
                    <img src={avatarDraft} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-extrabold text-slate-900 leading-tight truncate">
                      {displayName}
                    </h2>
                    <Badge tone={user?.role === 'admin' ? 'indigo' : 'slate'}>
                      {user?.role === 'admin' ? 'Administrator Account' : 'Customer Account'}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    {user?.username ? `Full name: ${user.name}` : 'Signed-in Eventix profile'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                  Upload Photo
                  <input
                    type="file"
                    aria-label="Upload profile picture"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => void handleAvatarFileChange(e)}
                    className="sr-only"
                  />
                </label>
                {avatarDraft && (
                  <button
                    type="button"
                    onClick={() => setAvatarDraft(null)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="p-6 space-y-5 flex-1">
            <div className="rounded-xl border border-violet-200/80 bg-violet-50/35 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <Input
                    label="Username (optional)"
                    placeholder="e.g. aditya_live"
                    value={usernameDraft}
                    onChange={(e) => setUsernameDraft(e.target.value)}
                    error={usernameError ?? undefined}
                    maxLength={30}
                  />
                </div>
                <Button type="submit" disabled={profileMutation.isPending}>
                  {profileMutation.isPending ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Once set, your username is shown across the portal instead of your full name. Event
                tickets and QR passes always display your account full name.
              </p>
              {profileError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
                >
                  {profileError}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Full Name (Non-editable)
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">{user?.name}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Email Address (Non-editable)
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900 break-all">{user?.email}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Account Role
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900 capitalize">{user?.role}</p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Active Tickets Held
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {bookingsQuery.isLoading
                    ? '—'
                    : `${totalTickets} ${totalTickets === 1 ? 'pass' : 'passes'}`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Confirmed Spend
                </p>
                <p className="mt-1.5 text-sm font-bold text-violet-700">
                  {bookingsQuery.isLoading ? '—' : formatInrNumeric(totalSpent)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Followed Events &amp; Organizers
                </p>
                <p className="mt-1.5 text-sm font-bold text-slate-900">
                  {followsQuery.isLoading ? '—' : `${followedCount} followed`}
                </p>
              </div>
            </div>
          </form>
        </section>

        {/* Activity & Quick Shortcuts (Right Column) */}
        <div className="flex flex-col gap-6">
          <section
            aria-label="Activity summary"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Activity Overview
            </h3>
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-violet-50/80 border border-violet-100 p-3">
                <p className="text-xl font-extrabold text-violet-700">
                  {bookingsQuery.isLoading ? '—' : bookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Bookings</p>
              </div>
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-3">
                <p className="text-xl font-extrabold text-emerald-700">
                  {bookingsQuery.isLoading ? '—' : confirmedBookings.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Confirmed</p>
              </div>
              <div className="rounded-xl bg-indigo-50/80 border border-indigo-100 p-3">
                <p className="text-xl font-extrabold text-indigo-700">
                  {eventsQuery.isLoading ? '—' : upcomingEventsCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-600 mt-0.5">Live Events</p>
              </div>
            </div>
          </section>

          <section
            aria-label="Quick shortcuts"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 flex-1"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Shortcuts
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                to="/explore"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">Explore Events</p>
                  <p className="text-xs text-slate-500">Browse live concerts, talks &amp; shows</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              <Link
                to="/bookings"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">My Bookings</p>
                  <p className="text-xs text-slate-500">View QR passes, PDFs &amp; cancellations</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              <Link
                to="/faq"
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 hover:border-violet-300 hover:bg-violet-50/40 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">Help &amp; FAQ</p>
                  <p className="text-xs text-slate-500">Answers on tickets, refunds &amp; access</p>
                </div>
                <span className="text-violet-600 font-bold">→</span>
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 hover:bg-indigo-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-bold text-indigo-900">Admin Console</p>
                    <p className="text-xs text-indigo-600">Manage events, seats &amp; QR check-in</p>
                  </div>
                  <span className="text-indigo-700 font-bold">→</span>
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
