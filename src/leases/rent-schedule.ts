/**
 * Pure rent-schedule logic. No framework imports, so it is trivial to test.
 *
 * Amounts are integers in kuruş. Dates are handled in UTC so a schedule never
 * shifts by a day because of the server's time zone.
 */

export interface RentScheduleInput {
  startDate: Date;
  endDate: Date;
  /** Monthly rent in kuruş for the first contract year. */
  monthlyRent: number;
  /** Day of month the rent is due (1-31). Clamped to the last day in shorter months. */
  dueDay: number;
  /**
   * Increase applied at every contract anniversary, in percent (e.g. 25 for 25%).
   * In Turkey this is usually capped by the 12-month average CPI (TÜFE).
   */
  annualIncreasePercent?: number;
}

export interface ScheduledInstallment {
  /** Billing period as YYYY-MM. */
  period: string;
  dueDate: Date;
  amount: number;
  /** 0 for the first contract year, 1 for the second, ... */
  contractYear: number;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function utcDate(year: number, monthIndex: number, day: number): Date {
  return new Date(Date.UTC(year, monthIndex, day));
}

function startOfUtcDay(d: Date): Date {
  return utcDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** Rent for a given contract year, rounded to the kuruş after each yearly increase. */
export function rentForContractYear(monthlyRent: number, annualIncreasePercent: number, contractYear: number): number {
  let amount = monthlyRent;
  for (let y = 0; y < contractYear; y++) {
    amount = Math.round((amount * (100 + annualIncreasePercent)) / 100);
  }
  return amount;
}

export function generateRentSchedule(input: RentScheduleInput): ScheduledInstallment[] {
  const { monthlyRent, dueDay } = input;
  const increase = input.annualIncreasePercent ?? 0;
  const start = startOfUtcDay(input.startDate);
  const end = startOfUtcDay(input.endDate);

  if (!Number.isSafeInteger(monthlyRent) || monthlyRent <= 0) {
    throw new RangeError('monthlyRent must be a positive integer (kuruş)');
  }
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    throw new RangeError('dueDay must be between 1 and 31');
  }
  if (end <= start) {
    throw new RangeError('endDate must be after startDate');
  }
  if (increase < 0) {
    throw new RangeError('annualIncreasePercent cannot be negative');
  }

  const schedule: ScheduledInstallment[] = [];
  let year = start.getUTCFullYear();
  let month = start.getUTCMonth();

  for (let monthOffset = 0; ; monthOffset++) {
    const day = Math.min(dueDay, daysInMonth(year, month));
    let dueDate = utcDate(year, month, day);
    // First month: if the due day already passed when the lease starts, bill on the start date.
    if (monthOffset === 0 && dueDate < start) dueDate = start;
    if (dueDate > end) break;

    const contractYear = Math.floor(monthOffset / 12);
    schedule.push({
      period: `${year}-${String(month + 1).padStart(2, '0')}`,
      dueDate,
      amount: rentForContractYear(monthlyRent, increase, contractYear),
      contractYear,
    });

    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }

  return schedule;
}
