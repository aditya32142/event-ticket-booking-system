import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface TicketPdfInput {
  ticketCode: string;
  bookingId: string;
  attendeeName: string;
  attendeeEmail: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: Date;
  checkedInAt: Date | null;
  event: {
    code: string;
    name: string;
    venue: string;
    organizerName: string;
    category: string;
    dateTime: Date;
  };
}

/**
 * Extracts canonical ETX-* ticketCode from either a plain ticket code string
 * or a JSON QR payload scanned at check-in.
 */
export function extractTicketCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { ticketCode?: unknown };
      if (typeof parsed.ticketCode === 'string' && parsed.ticketCode.trim().length > 0) {
        return parsed.ticketCode.trim().toUpperCase();
      }
    } catch {
      // Fall through and treat as raw code string.
    }
  }
  return trimmed.toUpperCase();
}

/**
 * Generates an Eventix PDF ticket pass with an embedded QR code PNG buffer.
 */
export async function generateBookingTicketPdf(input: TicketPdfInput): Promise<Buffer> {
  const qrPayload = JSON.stringify({
    ticketCode: input.ticketCode,
    bookingId: input.bookingId,
    eventCode: input.event.code,
  });
  const qrBuffer = await QRCode.toBuffer(qrPayload, {
    type: 'png',
    width: 180,
    margin: 1,
    color: { dark: '#1e1b4b', light: '#ffffff' },
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 32 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 76).fill('#4c1d95');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text('EVENTIX', 32, 22);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#ddd6fe')
      .text('OFFICIAL EVENT PASS', 32, 47);

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#ffffff')
      .text(input.status.toUpperCase(), doc.page.width - 140, 32, {
        width: 108,
        align: 'right',
      });

    // Event details (left column)
    const contentTop = 98;
    doc.fillColor('#4f46e5').font('Helvetica-Bold').fontSize(9).text(
      `${input.event.category.toUpperCase()}  ·  ${input.event.code}`,
      32,
      contentTop,
    );
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(17)
      .text(input.event.name, 32, contentTop + 16, { width: 340 });

    const detailsTop = contentTop + 68;
    doc.font('Helvetica').fontSize(10).fillColor('#475569');
    doc.text(`Venue: ${input.event.venue}`, 32, detailsTop, { width: 340 });
    doc.text(`Organizer: ${input.event.organizerName}`, 32, detailsTop + 18, { width: 340 });
    doc.text(
      `Event Date (UTC): ${input.event.dateTime.toISOString().replace('T', ' ').slice(0, 16)} UTC`,
      32,
      detailsTop + 36,
      { width: 340 },
    );

    doc
      .moveTo(32, detailsTop + 62)
      .lineTo(370, detailsTop + 62)
      .strokeColor('#e2e8f0')
      .stroke();

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(10);
    doc.text(`Attendee: ${input.attendeeName}`, 32, detailsTop + 74, { width: 340 });
    doc.font('Helvetica').fillColor('#475569').fontSize(9.5);
    doc.text(`Email: ${input.attendeeEmail}`, 32, detailsTop + 91, { width: 340 });
    doc.text(
      `Tickets: ${input.tickets}   |   Total Paid: INR ${input.totalPrice.toFixed(2)}`,
      32,
      detailsTop + 109,
      { width: 340 },
    );
    doc.text(`Ticket Code: ${input.ticketCode}`, 32, detailsTop + 127, { width: 340 });

    // QR Code card (right column)
    const qrX = doc.page.width - 184;
    const qrY = 104;
    doc.roundedRect(qrX - 10, qrY - 10, 162, 198, 10).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.image(qrBuffer, qrX + 1, qrY, { width: 140, height: 140 });
    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(input.ticketCode, qrX - 6, qrY + 150, { width: 154, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8)
      .text(
        input.checkedInAt ? 'CHECKED IN' : 'SCAN AT ENTRY GATE',
        qrX - 6,
        qrY + 166,
        { width: 154, align: 'center' },
      );

    doc.end();
  });
}

export { extractTicketCode as parseTicketCodeFromScan };

export async function generateBookingPdfBuffer(input: {
  ticketCode: string;
  bookingId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string | Date;
  checkedInAt?: string | Date | null;
  attendeeName: string;
  attendeeEmail: string;
  event: {
    code: string;
    name: string;
    venue: string;
    organizerName?: string;
    category: string;
    dateTime: string | Date;
  };
}): Promise<Buffer> {
  return generateBookingTicketPdf({
    ticketCode: input.ticketCode,
    bookingId: input.bookingId,
    attendeeName: input.attendeeName,
    attendeeEmail: input.attendeeEmail,
    tickets: input.tickets,
    unitPrice: input.unitPrice,
    totalPrice: input.totalPrice,
    status: input.status,
    bookedAt: typeof input.bookedAt === 'string' ? new Date(input.bookedAt) : input.bookedAt,
    checkedInAt: input.checkedInAt
      ? typeof input.checkedInAt === 'string'
        ? new Date(input.checkedInAt)
        : input.checkedInAt
      : null,
    event: {
      code: input.event.code,
      name: input.event.name,
      venue: input.event.venue,
      organizerName: input.event.organizerName ?? 'Eventix Live',
      category: input.event.category,
      dateTime:
        typeof input.event.dateTime === 'string' ? new Date(input.event.dateTime) : input.event.dateTime,
    },
  });
}
