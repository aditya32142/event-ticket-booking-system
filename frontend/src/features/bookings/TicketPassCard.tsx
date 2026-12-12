import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { BookingDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { formatLocalDateTime } from '../../lib/dates';
import { getEventMedia } from '../../lib/eventMedia';
import { formatInrNumeric } from '../../lib/money';

export function TicketPassCard({
  booking,
  attendeeName,
}: {
  booking: BookingDTO;
  attendeeName?: string;
}) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  const ticketCode =
    booking.ticketCode ??
    `ETX-${booking.id.replace(/-/g, '').slice(0, 10).toUpperCase()}`;

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://geteventix.vercel.app';
    const passUrl = `${origin}/pass/${ticketCode}`;

    QRCode.toDataURL(passUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl(null);
      });

    return () => {
      active = false;
    };
  }, [ticketCode]);

  const media = getEventMedia({
    id: booking.event.id,
    code: booking.event.code,
    name: booking.event.name,
    category: booking.event.category,
    imageUrl: booking.event.imageUrl ?? null,
  });

  const items = booking.items ?? [];
  const hasSeats = items.length > 0 || Boolean(booking.event.hasAssignedSeating);
  const ticketTypeLabel = hasSeats
    ? `Assigned Seating${items[0]?.categoryName ? ` · ${items[0].categoryName}` : ''}`
    : 'General Admission';
  const seatLabels = items.map((item) => `${item.seatLabel} (${item.categoryName})`).join(', ');
  const attendeeSummary =
    items.length > 0
      ? Array.from(new Set(items.map((item) => item.attendeeName))).join(', ')
      : attendeeName ?? 'Eventix Guest';

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Purple Ticket Header */}
      <div className="bg-gradient-to-r from-[#4c1d95] to-indigo-700 px-5 py-4 flex items-center justify-between text-white">
        <div>
          <p className="text-base font-extrabold tracking-tight">EVENTIX</p>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-200">
            Official Event Pass
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={booking.status === 'confirmed' ? 'emerald' : 'slate'}>
            {booking.status}
          </Badge>
          {booking.checkedInAt && <Badge tone="indigo">Checked In</Badge>}
        </div>
      </div>

      {/* Wide Event Banner */}
      <div className={`relative h-36 sm:h-40 w-full overflow-hidden bg-gradient-to-br ${media.gradient}`}>
        <img
          src={media.src}
          alt={`${booking.event.name} banner`}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end p-4 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-violet-200">
            {booking.event.category} · {booking.event.code}
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold leading-snug line-clamp-2">
            {booking.event.name}
          </h3>
        </div>
      </div>

      {/* Body: Event, Attendee, Seat Details & QR */}
      <div className="p-5 grid grid-cols-1 sm:grid-cols-[1fr_176px] gap-5 items-center">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
          <div>
            <dt className="text-slate-500 font-medium">Event Date</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">
              {formatLocalDateTime(booking.event.dateTime)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Venue</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{booking.event.venue}</dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Attendee(s)</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{attendeeSummary}</dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Ticket Type</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{ticketTypeLabel}</dd>
          </div>
          {seatLabels && (
            <div className="sm:col-span-2">
              <dt className="text-slate-500 font-medium">Selected Seat(s)</dt>
              <dd className="font-bold text-violet-700 mt-0.5">{seatLabels}</dd>
            </div>
          )}
          <div>
            <dt className="text-slate-500 font-medium">Tickets</dt>
            <dd className="font-semibold text-slate-900 mt-0.5">{booking.tickets}</dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Amount Paid</dt>
            <dd className="font-extrabold text-violet-700 mt-0.5">
              {formatInrNumeric(booking.totalPrice)}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center text-center">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`QR pass ${ticketCode}`}
              className="h-36 w-36 rounded-lg border border-slate-200 bg-white p-1.5"
            />
          ) : (
            <div className="h-36 w-36 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
              Generating QR...
            </div>
          )}
          <p className="font-mono text-xs font-extrabold text-slate-900 mt-2">{ticketCode}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
            {booking.checkedInAt ? 'Checked In' : 'Scan to verify pass'}
          </p>
        </div>
      </div>
    </div>
  );
}
