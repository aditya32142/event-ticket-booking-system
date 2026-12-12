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
  const ticketTypeLabel = hasSeats ? 'Assigned Seating' : 'General Admission';

  const attendeeRows =
    items.length > 0
      ? items.map((item) => ({
          id: item.id,
          name: item.attendeeName,
          seat: item.seatLabel,
          category: item.categoryName,
          type: 'Assigned Seating',
          amount: formatInrNumeric(item.unitPrice),
        }))
      : [
          {
            id: booking.id,
            name: attendeeName ?? 'Eventix Guest',
            seat: 'General',
            category: 'Standard',
            type: ticketTypeLabel,
            amount: formatInrNumeric(booking.totalPrice),
          },
        ];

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
          <Badge tone={booking.status === 'confirmed' ? 'emerald' : 'rose'}>
            {booking.status}
          </Badge>
          {booking.checkedInAt && <Badge tone="indigo">Checked In</Badge>}
        </div>
      </div>

      {/* Wide Event Banner */}
      <div className={`relative h-44 sm:h-56 w-full overflow-hidden bg-slate-950`}>
        <img
          src={media.src}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover scale-110 blur-xl opacity-45"
        />
        <img
          src={media.src}
          alt={`${booking.event.name} banner`}
          width={800}
          height={450}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onError={(e) => {
            if (media.fallbackSrc && e.currentTarget.src !== media.fallbackSrc) {
              e.currentTarget.src = media.fallbackSrc;
            }
          }}
          className="relative h-full w-full object-contain"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent flex flex-col justify-end px-4 pb-3.5 pt-8 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-violet-200">
            {booking.event.category} · {booking.event.code}
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold leading-snug line-clamp-2">
            {booking.event.name}
          </h3>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Section 1: Event Information + QR */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_168px] gap-5 items-start">
          <section className="space-y-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
              Event Information
            </h4>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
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
                <dt className="text-slate-500 font-medium">Organizer</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {booking.event.organizerName ?? 'Eventix Live'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 font-medium">Ticket Code</dt>
                <dd className="font-mono font-bold text-slate-900 mt-0.5">{ticketCode}</dd>
              </div>
            </dl>
          </section>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center text-center">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt={`QR pass ${ticketCode}`}
                width={136}
                height={136}
                className="h-32 w-32 rounded-lg border border-slate-200 bg-white p-1"
              />
            ) : (
              <div className="h-32 w-32 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                Generating QR...
              </div>
            )}
            <p className="font-mono text-xs font-extrabold text-slate-900 mt-2">{ticketCode}</p>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
              {booking.checkedInAt ? 'Checked In' : 'Scan to verify pass'}
            </p>
          </div>
        </div>

        {/* Section 2: Attendee & Ticket Details Table */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
              Attendee &amp; Ticket Details
            </h4>
            <span className="text-xs font-bold text-slate-700">
              {booking.tickets} {booking.tickets === 1 ? 'Ticket' : 'Tickets'} · Total Paid:{' '}
              <span className="text-violet-700">{formatInrNumeric(booking.totalPrice)}</span>
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Attendee</th>
                  <th className="px-3.5 py-2.5 font-semibold">Seat</th>
                  <th className="px-3.5 py-2.5 font-semibold">Category</th>
                  <th className="px-3.5 py-2.5 font-semibold">Ticket Type</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {attendeeRows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900">{row.name}</td>
                    <td className="px-3.5 py-2.5 font-bold text-violet-700">{row.seat}</td>
                    <td className="px-3.5 py-2.5 text-slate-700">{row.category}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{row.type}</td>
                    <td className="px-3.5 py-2.5 font-semibold text-slate-900 text-right">
                      {row.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
