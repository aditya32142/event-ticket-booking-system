import { useState } from 'react';
import { ApiError } from '../../api/client';
import { downloadBookingTicketPdf } from '../../api/bookingsApi';
import type { BookingDTO } from '../../api/types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { TicketPassCard } from './TicketPassCard';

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
  const [downloading, setDownloading] = useState(false);

  if (!booking) return null;

  const ticketCode =
    booking.ticketCode ??
    `ETX-${booking.id.replace(/-/g, '').slice(0, 10).toUpperCase()}`;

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
      size="xl"
      title="Eventix Ticket Pass"
      description={`${booking.event.name} · ${booking.event.code}`}
    >
      <div className="space-y-4">
        <TicketPassCard booking={booking} />

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
          >
            {downloading ? 'Downloading PDF...' : 'Download PDF Ticket'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
