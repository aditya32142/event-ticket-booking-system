import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ApiError } from '../../api/client';
import { downloadBookingTicketPdf } from '../../api/bookingsApi';
import type { BookingDTO } from '../../api/types';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { formatLocalDateTime } from '../../lib/dates';
import { formatInrNumeric } from '../../lib/money';

export function TicketPassModal({
  booking,
  open,
  onOpenChange,
}: {
  booking: BookingDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { showToast } = useToast();
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const ticketCode =
    booking?.ticketCode ??
    (booking ? `ETX-${booking.id.replace(/-/g, '').slice(0, 10).toUpperCase()}` : '');

  useEffect(() => {
    let active = true;
    if (!open || !booking) {
      setQrUrl(null);
      return;
    }

    const payload = JSON.stringify({
      ticketCode,
      bookingId: booking.id,
      eventCode: booking.event.code,
    });

    QRCode.toDataURL(payload, {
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
  }, [open, booking, ticketCode]);

  if (!booking) return null;

  async function handleDownloadPdf() {
    if (!booking) return;
    setDownloading(true);
    try {
      await downloadBookingTicketPdf(booking.id, ticketCode);
      showToast('PDF ticket pass downloaded.');
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to download PDF ticket right now.',
        'error',
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Eventix Ticket Pass"
      description={`${booking.event.name} · ${booking.event.code}`}
    >
      <div className="space-y-4">
        <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/60 to-white p-5 flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-2">
            <Badge tone={booking.status === 'confirmed' ? 'emerald' : 'slate'}>
              {booking.status}
            </Badge>
            {booking.checkedInAt && <Badge tone="indigo">Checked In</Badge>}
          </div>

          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`QR pass ${ticketCode}`}
              className="h-48 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs"
            />
          ) : (
            <div className="h-48 w-48 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
              Generating QR...
            </div>
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Pass Verification Code
            </p>
            <p className="font-mono text-base font-extrabold text-slate-900 mt-0.5">
              {ticketCode}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm">
          <div>
            <dt className="text-slate-500 font-medium">Venue</dt>
            <dd className="font-semibold text-slate-900">{booking.event.venue}</dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Schedule</dt>
            <dd className="font-semibold text-slate-900">
              {formatLocalDateTime(booking.event.dateTime)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Tickets</dt>
            <dd className="font-semibold text-slate-900">
              {booking.tickets} {booking.tickets === 1 ? 'seat' : 'seats'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Total Paid</dt>
            <dd className="font-semibold text-slate-900">
              {formatInrNumeric(booking.totalPrice)}
            </dd>
          </div>
        </dl>

        <div className="flex justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={() => void handleDownloadPdf()} disabled={downloading}>
            {downloading ? 'Preparing PDF...' : 'Download PDF Ticket'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
