import { z } from 'zod';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export const MAX_SEAT_SANITY_BOUND = 1_000_000;
export const MAX_PRICE_SANITY_BOUND = 99_999_999.99;

const eventCodeSchema = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .toUpperCase()
  .min(3, 'Event code must be 3 to 20 characters')
  .max(20, 'Event code must be 3 to 20 characters')
  .regex(/^[A-Z0-9-]+$/, 'Event code may only contain letters, digits, and hyphens');

const eventNameSchema = z
  .string({ required_error: 'Event name is required' })
  .trim()
  .min(1, 'Event name must not be blank')
  .max(150, 'Event name must be at most 150 characters');

const eventVenueSchema = z
  .string({ required_error: 'Venue is required' })
  .trim()
  .min(1, 'Venue must not be blank')
  .max(150, 'Venue must be at most 150 characters');

const organizerNameSchema = z
  .string()
  .trim()
  .min(1, 'Organizer name must not be blank')
  .max(120, 'Organizer name must be at most 120 characters');

const eventCategorySchema = z
  .string({
    required_error: 'Category is required',
    invalid_type_error: 'Category must be a string slug',
  })
  .trim()
  .toLowerCase()
  .min(2, 'Category slug must be 2 to 60 characters')
  .max(60, 'Category slug must be 2 to 60 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Category slug may only contain lowercase letters, digits, and hyphens');

const eventDateTimeSchema = z
  .string({ required_error: 'Date and time are required' })
  .datetime({ offset: true, message: 'dateTime must be a valid ISO 8601 timestamp with timezone' })
  .transform((val) => new Date(val));

const ticketPriceSchema = z
  .number({
    required_error: 'Ticket price is required',
    invalid_type_error: 'Ticket price must be a number',
  })
  .finite('Ticket price must be a finite number')
  .min(0, 'Ticket price must be at least 0')
  .max(MAX_PRICE_SANITY_BOUND, `Ticket price must not exceed ${MAX_PRICE_SANITY_BOUND}`)
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val.toString()), {
    message: 'Ticket price may have at most 2 decimal places',
  });

const seatsCountSchema = z
  .number({
    required_error: 'Seats available is required',
    invalid_type_error: 'Seats available must be a number',
  })
  .int('Seats available must be a whole number')
  .min(0, 'Seats available must be at least 0')
  .max(MAX_SEAT_SANITY_BOUND, `Seats available must not exceed ${MAX_SEAT_SANITY_BOUND}`);

const imageUrlSchema = z
  .string()
  .trim()
  .max(500_000, 'Event image URL or upload data is too large')
  .refine(
    (val) =>
      val.length === 0 ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/') ||
      val.startsWith('data:image/'),
    'Event image must be a valid HTTP(S) URL, relative path, or image upload',
  )
  .transform((val) => (val.length === 0 ? null : val))
  .nullable()
  .optional();

export const createEventSchema = z
  .object({
    code: eventCodeSchema,
    name: eventNameSchema,
    venue: eventVenueSchema,
    organizerName: organizerNameSchema.optional(),
    category: eventCategorySchema,
    dateTime: eventDateTimeSchema,
    ticketPrice: ticketPriceSchema,
    seatsAvailable: seatsCountSchema,
    imageUrl: imageUrlSchema,
  })
  .strict();

export const updateEventSchema = z
  .object({
    code: eventCodeSchema,
    name: eventNameSchema,
    venue: eventVenueSchema,
    organizerName: organizerNameSchema.optional(),
    category: eventCategorySchema,
    dateTime: eventDateTimeSchema,
    ticketPrice: ticketPriceSchema,
    totalSeats: seatsCountSchema.optional(),
    imageUrl: imageUrlSchema,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const keys = Object.keys(data);
    for (const key of keys) {
      if (key === 'seatsAvailable') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `Cannot edit ${key} here; use totalSeats or the add-seats endpoint instead`,
        });
      } else if (
        ![
          'code',
          'name',
          'venue',
          'organizerName',
          'category',
          'dateTime',
          'ticketPrice',
          'totalSeats',
          'imageUrl',
        ].includes(key)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `Unrecognized key '${key}' in request body`,
        });
      }
    }
  });

export const addSeatsSchema = z
  .object({
    seats: z
      .number({
        required_error: 'Seats count is required',
        invalid_type_error: 'Seats must be a number',
      })
      .int('Seats must be a whole number')
      .min(1, 'Seats must be at least 1')
      .max(MAX_SEAT_SANITY_BOUND, `Seats must not exceed ${MAX_SEAT_SANITY_BOUND}`),
  })
  .strict();

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Event ID must be a valid UUID'),
});

const queryPriceSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Price filter must be a non-negative number with at most 2 decimals')
  .transform((val) => Number(val));

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).max(150).optional(),
    venue: z.string().trim().min(1).max(150).optional(),
    category: eventCategorySchema.optional(),
    dateFrom: eventDateTimeSchema.optional(),
    dateTo: eventDateTimeSchema.optional(),
    minPrice: queryPriceSchema.optional(),
    maxPrice: queryPriceSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.dateFrom && data.dateTo && data.dateFrom.getTime() > data.dateTo.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateFrom'],
        message: 'dateFrom must be before or equal to dateTo',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must be less than or equal to maxPrice',
      });
    }
  });

export const seatLayoutCategorySchema = z
  .object({
    name: z.string().trim().min(1, 'Category name is required').max(40),
    price: z.coerce
      .number()
      .finite()
      .min(0, 'Price must be non-negative')
      .max(99_999_999.99)
      .refine((v) => Math.round(v * 100) === v * 100, {
        message: 'Price must have at most 2 decimal places',
      }),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code')
      .default('#6d28d9'),
    rows: z.array(z.string().trim().min(1).max(10)).min(1, 'Select at least one row'),
    seatsPerRow: z.coerce.number().int().min(1).max(50),
  })
  .strict();

export const configureSeatLayoutSchema = z
  .object({
    categories: z.array(seatLayoutCategorySchema).min(1).max(10),
  })
  .strict()
  .superRefine((data, ctx) => {
    const names = new Set<string>();
    const rowSet = new Set<string>();
    for (let i = 0; i < data.categories.length; i += 1) {
      const cat = data.categories[i]!;
      const normName = cat.name.toLowerCase();
      if (names.has(normName)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories', i, 'name'],
          message: `Duplicate seat category '${cat.name}'`,
        });
      }
      names.add(normName);

      for (const row of cat.rows) {
        const normRow = row.toUpperCase();
        if (rowSet.has(normRow)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['categories', i, 'rows'],
            message: `Row '${normRow}' cannot belong to multiple categories`,
          });
        }
        rowSet.add(normRow);
      }
    }
  });

export const updateSeatsStatusSchema = z
  .object({
    seatIds: z.array(z.string().uuid('Seat ID must be a valid UUID')).min(1).max(200),
    status: z.enum(['available', 'blocked']),
  })
  .strict();

export const uploadEventImageSchema = z
  .object({
    dataUrl: z.string().min(1, 'Image data is required'),
    existingUrl: z.string().nullable().optional(),
  })
  .strict();

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
export type ConfigureSeatLayoutInput = z.infer<typeof configureSeatLayoutSchema>;
export type UpdateSeatsStatusInput = z.infer<typeof updateSeatsStatusSchema>;
export type UploadEventImageInput = z.infer<typeof uploadEventImageSchema>;
