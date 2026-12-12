export interface AdminOverviewMetricsDTO {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  registeredCustomers: number;
  revenue: number;
}

export interface AdminBookingItemDTO {
  id: string;
  seatLabel: string;
  categoryName: string;
  unitPrice: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
}

export interface AdminBookingRecordDTO {
  id: string;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  checkedInAt: string | null;
  customer: {
    id: string;
    name: string;
    email: string;
    username: string | null;
  };
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    dateTime: string;
  };
  items: AdminBookingItemDTO[];
}

export interface AdminCustomerRecordDTO {
  id: string;
  name: string;
  email: string;
  username: string | null;
  createdAt: string;
  totalBookings: number;
  confirmedBookings: number;
  totalSpent: number;
}

export interface AdminOverviewResponseDTO {
  metrics: AdminOverviewMetricsDTO;
  recentBookings: AdminBookingRecordDTO[];
}

export interface AdminRepository {
  getOverviewMetrics(now: Date): Promise<AdminOverviewMetricsDTO>;
  listAllBookings(limit?: number): Promise<AdminBookingRecordDTO[]>;
  listCustomers(): Promise<AdminCustomerRecordDTO[]>;
}

/**
 * Coordinates administrative dashboard metrics, booking oversight, and customer summaries.
 */
export class AdminService {
  constructor(private readonly repo: AdminRepository) {}

  async getOverview(now: Date): Promise<AdminOverviewResponseDTO> {
    const [metrics, recentBookings] = await Promise.all([
      this.repo.getOverviewMetrics(now),
      this.repo.listAllBookings(5),
    ]);
    return { metrics, recentBookings };
  }

  listBookings(): Promise<AdminBookingRecordDTO[]> {
    return this.repo.listAllBookings();
  }

  listCustomers(): Promise<AdminCustomerRecordDTO[]> {
    return this.repo.listCustomers();
  }
}
