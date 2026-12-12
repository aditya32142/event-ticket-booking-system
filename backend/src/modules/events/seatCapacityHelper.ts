import { ConflictError } from '../../domain/errors.js';

export interface SeatRecordForAdjustment {
  id: string;
  categoryId: string;
  rowLabel: string;
  seatNumber: number;
  seatLabel: string;
  status: 'AVAILABLE' | 'BOOKED' | 'BLOCKED';
}

export interface CategoryRecordForAdjustment {
  id: string;
  name: string;
}

export interface PlannedSeatCreate {
  categoryId: string;
  rowLabel: string;
  seatNumber: number;
  seatLabel: string;
  status: 'AVAILABLE';
}

export interface DynamicSeatAdjustmentPlan {
  seatsToCreate: PlannedSeatCreate[];
  seatsToDelete: string[];
}

function nextRowLabel(current: string | null): string {
  if (!current) return 'A';
  const chars = current.toUpperCase().split('');
  let i = chars.length - 1;
  while (i >= 0) {
    if (chars[i] !== 'Z') {
      chars[i] = String.fromCharCode(chars[i]!.charCodeAt(0) + 1);
      return chars.join('');
    }
    chars[i] = 'A';
    i -= 1;
  }
  return `A${chars.join('')}`;
}

function compareRowLabels(a: string, b: string): number {
  if (a.length !== b.length) return a.length - b.length;
  return a.localeCompare(b);
}

/**
 * Computes seat additions or unbooked tail deletions needed to match targetTotalSeats.
 */
export function planDynamicSeatAdjustment(
  seats: SeatRecordForAdjustment[],
  categories: CategoryRecordForAdjustment[],
  targetTotalSeats: number,
): DynamicSeatAdjustmentPlan {
  const currentTotal = seats.length;
  if (targetTotalSeats === currentTotal) {
    return { seatsToCreate: [], seatsToDelete: [] };
  }

  if (targetTotalSeats < currentTotal) {
    const toRemoveCount = currentTotal - targetTotalSeats;
    const bookedCount = seats.filter((s) => s.status === 'BOOKED').length;
    const removable = [...seats]
      .filter((s) => s.status !== 'BOOKED')
      .sort((a, b) => {
        const rowCmp = compareRowLabels(b.rowLabel, a.rowLabel);
        if (rowCmp !== 0) return rowCmp;
        return b.seatNumber - a.seatNumber;
      });

    if (removable.length < toRemoveCount) {
      throw new ConflictError(
        'CAPACITY_BELOW_BOOKED',
        `Seat capacity cannot be less than already booked seats (${bookedCount})`,
      );
    }

    return {
      seatsToCreate: [],
      seatsToDelete: removable.slice(0, toRemoveCount).map((s) => s.id),
    };
  }

  const fallbackCategory = categories[categories.length - 1];
  if (!fallbackCategory) {
    throw new ConflictError(
      'SEAT_CATEGORY_REQUIRED',
      'At least one seat category is required to expand assigned seating',
    );
  }

  const toAddCount = targetTotalSeats - currentTotal;
  const sorted = [...seats].sort((a, b) => {
    const rowCmp = compareRowLabels(a.rowLabel, b.rowLabel);
    if (rowCmp !== 0) return rowCmp;
    return a.seatNumber - b.seatNumber;
  });

  const existingLabels = new Set(seats.map((s) => s.seatLabel));
  const maxSeatNum = seats.reduce((max, s) => Math.max(max, s.seatNumber), 0);
  const seatsPerRow = Math.max(1, maxSeatNum || 6);

  const seatsToCreate: PlannedSeatCreate[] = [];
  const lastSeat = sorted[sorted.length - 1];

  if (lastSeat) {
    const lastRowSeats = sorted.filter((s) => s.rowLabel === lastSeat.rowLabel);
    const maxInLastRow = lastRowSeats.reduce((max, s) => Math.max(max, s.seatNumber), 0);
    const lastRowCategoryId = lastSeat.categoryId;

    for (let num = maxInLastRow + 1; num <= seatsPerRow && seatsToCreate.length < toAddCount; num += 1) {
      const seatLabel = `${lastSeat.rowLabel}${num}`;
      if (!existingLabels.has(seatLabel)) {
        existingLabels.add(seatLabel);
        seatsToCreate.push({
          categoryId: lastRowCategoryId,
          rowLabel: lastSeat.rowLabel,
          seatNumber: num,
          seatLabel,
          status: 'AVAILABLE',
        });
      }
    }
  }

  let currentRow = lastSeat ? nextRowLabel(lastSeat.rowLabel) : 'A';
  while (seatsToCreate.length < toAddCount) {
    for (let num = 1; num <= seatsPerRow && seatsToCreate.length < toAddCount; num += 1) {
      const seatLabel = `${currentRow}${num}`;
      if (!existingLabels.has(seatLabel)) {
        existingLabels.add(seatLabel);
        seatsToCreate.push({
          categoryId: fallbackCategory.id,
          rowLabel: currentRow,
          seatNumber: num,
          seatLabel,
          status: 'AVAILABLE',
        });
      }
    }
    currentRow = nextRowLabel(currentRow);
  }

  return { seatsToCreate, seatsToDelete: [] };
}
