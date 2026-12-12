import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

function loadCategoryBannerFallback(category: string): Buffer | null {
  const safeCat = ['concert', 'conference', 'sports', 'theatre', 'comedy'].includes(
    category.toLowerCase(),
  )
    ? category.toLowerCase()
    : 'concert';

  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'assets', 'banners', `${safeCat}.jpg`),
    path.resolve(moduleDir, '../../assets/banners', `${safeCat}.jpg`),
    path.resolve(moduleDir, '../../../assets/banners', `${safeCat}.jpg`),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      try {
        return readFileSync(candidate);
      } catch {
        // Try next candidate
      }
    }
  }
  return null;
}

function isSupportedPdfImageBuffer(buf: Buffer): boolean {
  if (buf.length < 4) return false;
  const isPng =
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return isPng || isJpeg;
}

function toPdfCompatibleUrl(url: string): string {
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    return url.replace('/upload/', '/upload/f_jpg,q_auto,w_900,c_limit/');
  }
  return url;
}

async function resolveEventBannerBuffer(
  imageUrl?: string | null,
  category = 'concert',
): Promise<Buffer | null> {
  if (imageUrl) {
    if (imageUrl.startsWith('data:image/')) {
      const commaIdx = imageUrl.indexOf(',');
      if (commaIdx !== -1) {
        try {
          const decoded = Buffer.from(imageUrl.slice(commaIdx + 1), 'base64');
          if (isSupportedPdfImageBuffer(decoded)) {
            return decoded;
          }
        } catch {
          // Fall through to category banner
        }
      }
    } else if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(toPdfCompatibleUrl(imageUrl), { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (isSupportedPdfImageBuffer(buf)) {
            return buf;
          }
        }
      } catch {
        // Fall through to category banner
      }
    }
  }
  return loadCategoryBannerFallback(category);
}

/**
 * Generates an A4 Eventix PDF ticket pass with event banner, structured Event & Attendee tables, and QR code.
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
    resolveEventBannerBuffer(input.event.imageUrl, input.event.category),
  ]);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'portrait', margin: 32 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageW = doc.page.width;
    const contentW = pageW - 64;

    // 1. Purple Ticket Header
    doc.rect(0, 0, pageW, 64).fill('#4c1d95');
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text('EVENTIX', 32, 16);
    doc.font('Helvetica').fontSize(9.5).fillColor('#ddd6fe').text('OFFICIAL EVENT PASS', 32, 40);
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#ffffff')
      .text(input.status.toUpperCase(), pageW - 150, 26, { width: 118, align: 'right' });

    // 2. Wide Event Banner
    const bannerY = 78;
    const bannerH = 156;
    if (bannerBuffer) {
      doc.save();
      doc.roundedRect(32, bannerY, contentW, bannerH, 10).clip();
      doc.rect(32, bannerY, contentW, bannerH).fill('#0f172a');
      try {
        doc.image(bannerBuffer, 32, bannerY, {
          fit: [contentW, bannerH],
          align: 'center',
          valign: 'center',
        });
      } catch {
        doc.rect(32, bannerY, contentW, bannerH).fill('#312e81');
      }
      doc.rect(32, bannerY + bannerH - 52, contentW, 52).fillOpacity(0.68).fill('#0f172a');
      doc.restore();
      doc.fillOpacity(1);
    } else {
      doc.roundedRect(32, bannerY, contentW, bannerH, 10).fill('#1e1b4b');
    }

    doc
      .fillColor('#ddd6fe')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(`${input.event.category.toUpperCase()}  ·  ${input.event.code}`, 46, bannerY + bannerH - 42);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(17)
      .text(input.event.name, 46, bannerY + bannerH - 26, { width: contentW - 28, ellipsis: true });

    // 3. Section 1: Event Information + QR Code Card
    const sec1Y = bannerY + bannerH + 20;
    doc
      .fillColor('#4c1d95')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('EVENT INFORMATION', 32, sec1Y);

    const infoBoxW = contentW - 172;
    const infoBoxY = sec1Y + 14;
    const infoRows: Array<[string, string]> = [
      ['Event Name', input.event.name],
      ['Category & Code', `${input.event.category.toUpperCase()} · ${input.event.code}`],
      ['Date (UTC)', `${input.event.dateTime.toISOString().replace('T', ' ').slice(0, 16)} UTC`],
      ['Venue', input.event.venue],
      ['Organizer', input.event.organizerName],
      ['Ticket Code', input.ticketCode],
    ];

    const rowH = 22;
    doc.roundedRect(32, infoBoxY, infoBoxW, infoRows.length * rowH, 8).fillAndStroke('#f8fafc', '#e2e8f0');
    infoRows.forEach(([label, val], idx) => {
      const y = infoBoxY + idx * rowH;
      if (idx > 0) {
        doc.moveTo(32, y).lineTo(32 + infoBoxW, y).strokeColor('#e2e8f0').stroke();
      }
      doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8.5).text(label, 42, y + 6, { width: 92 });
      doc.fillColor('#0f172a').font('Helvetica').fontSize(8.8).text(val, 138, y + 6, {
        width: infoBoxW - 116,
        ellipsis: true,
      });
    });

    // QR Card on right
    const qrX = 32 + infoBoxW + 16;
    const qrCardW = 156;
    doc.roundedRect(qrX, infoBoxY, qrCardW, 152, 8).fillAndStroke('#f8fafc', '#cbd5e1');
    doc.image(qrBuffer, qrX + 23, infoBoxY + 10, { width: 110, height: 110 });
    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(input.ticketCode, qrX + 8, infoBoxY + 124, { width: qrCardW - 16, align: 'center' });
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(7)
      .text(input.checkedInAt ? 'CHECKED IN' : 'SCAN TO VERIFY PASS', qrX + 8, infoBoxY + 137, {
        width: qrCardW - 16,
        align: 'center',
      });

    // 4. Section 2: Attendee & Ticket Details Table
    const sec2Y = infoBoxY + Math.max(infoRows.length * rowH, 152) + 22;
    doc
      .fillColor('#4c1d95')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('ATTENDEE & TICKET DETAILS', 32, sec2Y);
    doc
      .fillColor('#334155')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(
        `Tickets: ${input.tickets}  |  Total Paid: INR ${input.totalPrice.toFixed(2)}`,
        32,
        sec2Y,
        { width: contentW, align: 'right' },
      );

    const items = input.items ?? [];
    const tableRows =
      items.length > 0
        ? items.slice(0, 10).map((item) => ({
            attendee: item.attendeeName,
            seat: item.seatLabel,
            category: item.categoryName,
            type: 'Assigned Seating',
            amount: `INR ${item.unitPrice.toFixed(2)}`,
          }))
        : [
            {
              attendee: input.attendeeName,
              seat: 'General',
              category: 'Standard',
              type: input.event.hasAssignedSeating ? 'Assigned Seating' : 'General Admission',
              amount: `INR ${input.totalPrice.toFixed(2)}`,
            },
          ];

    const tableY = sec2Y + 16;
    const tRowH = 24;
    const totalTableH = (tableRows.length + 1) * tRowH;

    doc.roundedRect(32, tableY, contentW, totalTableH, 8).fillAndStroke('#ffffff', '#cbd5e1');
    // Table Header
    doc.rect(32, tableY, contentW, tRowH).fill('#f1f5f9');
    doc.fillColor('#334155').font('Helvetica-Bold').fontSize(8.5);
    doc.text('ATTENDEE', 42, tableY + 7, { width: 150 });
    doc.text('SEAT', 198, tableY + 7, { width: 62 });
    doc.text('CATEGORY', 266, tableY + 7, { width: 88 });
    doc.text('TICKET TYPE', 360, tableY + 7, { width: 100 });
    doc.text('AMOUNT', 466, tableY + 7, { width: 86, align: 'right' });

    tableRows.forEach((row, idx) => {
      const y = tableY + (idx + 1) * tRowH;
      doc.moveTo(32, y).lineTo(32 + contentW, y).strokeColor('#e2e8f0').stroke();
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5).text(row.attendee, 42, y + 7, {
        width: 150,
        ellipsis: true,
      });
      doc.fillColor('#4c1d95').font('Helvetica-Bold').fontSize(8.5).text(row.seat, 198, y + 7, {
        width: 62,
      });
      doc.fillColor('#334155').font('Helvetica').fontSize(8.5).text(row.category, 266, y + 7, {
        width: 88,
        ellipsis: true,
      });
      doc.fillColor('#475569').font('Helvetica').fontSize(8.5).text(row.type, 360, y + 7, {
        width: 100,
        ellipsis: true,
      });
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8.5).text(row.amount, 466, y + 7, {
        width: 86,
        align: 'right',
      });
    });

    const footerY = tableY + totalTableH + 16;
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8)
      .text(
        `Contact Email: ${input.attendeeEmail}  ·  Present this pass or QR code at entry gate.`,
        32,
        footerY,
        { width: contentW },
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
    imageUrl?: string | null;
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
      imageUrl: input.event.imageUrl ?? null,
    },
  });
}
