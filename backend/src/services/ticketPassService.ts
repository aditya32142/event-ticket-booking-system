import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

export interface TicketPdfItemInput {
  seatLabel: string;
  categoryName: string;
  unitPrice: number;
  attendeeName: string;
  attendeeEmail: string;
}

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
  passUrl?: string;
  items?: TicketPdfItemInput[];
  event: {
    code: string;
    name: string;
    venue: string;
    organizerName: string;
    category: string;
    dateTime: Date;
    imageUrl?: string | null;
    hasAssignedSeating?: boolean;
  };
}

/**
 * Extracts canonical ETX-* ticketCode from a pass URL, JSON QR payload, or plain ticket code.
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
  const passMatch = trimmed.match(/ETX-[A-Z0-9]+/i);
  if (passMatch) {
    return passMatch[0].toUpperCase();
  }
  return trimmed.toUpperCase();
}

async function resolveEventBannerBuffer(imageUrl?: string | null): Promise<Buffer | null> {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image/')) {
    const commaIdx = imageUrl.indexOf(',');
    if (commaIdx === -1) return null;
    try {
      return Buffer.from(imageUrl.slice(commaIdx + 1), 'base64');
    } catch {
      return null;
    }
  }
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(imageUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Generates an Eventix PDF ticket pass with a wide event banner and scannable pass QR code.
 */
export async function generateBookingTicketPdf(input: TicketPdfInput): Promise<Buffer> {
  const qrPayload = input.passUrl ?? `https://geteventix.vercel.app/pass/${input.ticketCode}`;
  const [qrBuffer, bannerBuffer] = await Promise.all([
    QRCode.toBuffer(qrPayload, {
      type: 'png',
      width: 180,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' },
    }),
    resolveEventBannerBuffer(input.event.imageUrl),
  ]);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A5', layout: 'landscape', margin: 28 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Purple Header Band
    doc.rect(0, 0, doc.page.width, 58).fill('#4c1d95');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(18).text('EVENTIX', 28, 15);
    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#ddd6fe')
      .text('OFFICIAL EVENT PASS', 28, 37);

    doc
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .fillColor('#ffffff')
      .text(input.status.toUpperCase(), doc.page.width - 140, 23, {
        width: 112,
        align: 'right',
      });

    // Wide Event Banner below header
    const bannerX = 28;
    const bannerY = 68;
    const bannerW = doc.page.width - 56;
    const bannerH = 74;

    if (bannerBuffer) {
      doc.save();
      doc.roundedRect(bannerX, bannerY, bannerW, bannerH, 8).clip();
      try {
        doc.image(bannerBuffer, bannerX, bannerY, {
          cover: [bannerW, bannerH],
          align: 'center',
          valign: 'center',
        });
      } catch {
        doc.rect(bannerX, bannerY, bannerW, bannerH).fill('#312e81');
      }
      doc.rect(bannerX, bannerY, bannerW, bannerH).fillOpacity(0.45).fill('#0f172a');
      doc.restore();
      doc.fillOpacity(1);
    } else {
      doc.roundedRect(bannerX, bannerY, bannerW, bannerH, 8).fill('#1e1b4b');
      doc.roundedRect(bannerX, bannerY, bannerW, 6, 3).fill('#7c3aed');
    }

    doc
      .fillColor('#ddd6fe')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`${input.event.category.toUpperCase()}  ·  ${input.event.code}`, bannerX + 14, bannerY + 14);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(15)
      .text(input.event.name, bannerX + 14, bannerY + 29, {
        width: bannerW - 28,
        ellipsis: true,
      });

    // Left Column: Event, Seat & Attendee Details
    const contentTop = bannerY + bannerH + 14;
    const leftW = 350;

    doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
    doc.text(`Venue: ${input.event.venue}`, 28, contentTop, { width: leftW });
    doc.text(
      `Date (UTC): ${input.event.dateTime.toISOString().replace('T', ' ').slice(0, 16)} UTC  ·  Organizer: ${input.event.organizerName}`,
      28,
      contentTop + 15,
      { width: leftW },
    );

    const items = input.items ?? [];
    const seatLabels = items.map((i) => `${i.seatLabel} (${i.categoryName})`).join(', ');
    const ticketTypeLabel =
      items.length > 0 || input.event.hasAssignedSeating
        ? `Assigned Seating${items[0]?.categoryName ? ` · ${items[0].categoryName}` : ''}`
        : 'General Admission';

    doc
      .moveTo(28, contentTop + 36)
      .lineTo(28 + leftW, contentTop + 36)
      .strokeColor('#e2e8f0')
      .stroke();

    const attendeeNames =
      items.length > 0
        ? Array.from(new Set(items.map((i) => i.attendeeName))).join(', ')
        : input.attendeeName;

    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5);
    doc.text(`Attendee(s): ${attendeeNames}`, 28, contentTop + 45, { width: leftW });
    doc.font('Helvetica').fillColor('#475569').fontSize(9);
    doc.text(`Contact Email: ${input.attendeeEmail}`, 28, contentTop + 61, { width: leftW });
    doc.text(`Ticket Type: ${ticketTypeLabel}`, 28, contentTop + 76, { width: leftW });
    if (seatLabels) {
      doc.fillColor('#4c1d95').font('Helvetica-Bold').fontSize(9);
      doc.text(`Selected Seat(s): ${seatLabels}`, 28, contentTop + 91, { width: leftW });
    }
    const summaryY = seatLabels ? contentTop + 108 : contentTop + 94;
    doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9.5);
    doc.text(
      `Tickets: ${input.tickets}   |   Amount Paid: INR ${input.totalPrice.toFixed(2)}`,
      28,
      summaryY,
      { width: leftW },
    );
    doc.font('Helvetica').fillColor('#64748b').fontSize(8.5);
    doc.text(`Ticket Code: ${input.ticketCode}`, 28, summaryY + 16, { width: leftW });

    // Right Column: QR Code Card
    const qrX = doc.page.width - 178;
    const qrY = contentTop;
    doc.roundedRect(qrX - 8, qrY - 6, 158, 174, 10).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.image(qrBuffer, qrX + 11, qrY + 2, { width: 120, height: 120 });
    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(input.ticketCode, qrX - 4, qrY + 128, { width: 150, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(7.5)
      .text(
        input.checkedInAt ? 'CHECKED IN' : 'SCAN TO VIEW / VERIFY PASS',
        qrX - 4,
        qrY + 143,
        { width: 150, align: 'center' },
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
