import { daysInMonth, generateRentSchedule, rentForContractYear } from '../src/leases/rent-schedule.js';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe('generateRentSchedule', () => {
  it('creates one installment per month for a one-year lease', () => {
    const schedule = generateRentSchedule({
      startDate: d('2026-01-01'),
      endDate: d('2026-12-31'),
      monthlyRent: 2_500_000,
      dueDay: 5,
    });
    expect(schedule).toHaveLength(12);
    expect(schedule[0]).toMatchObject({ period: '2026-01', amount: 2_500_000, contractYear: 0 });
    expect(schedule[0]!.dueDate.toISOString()).toBe('2026-01-05T00:00:00.000Z');
    expect(schedule[11]!.period).toBe('2026-12');
  });

  it('clamps the due day to the last day of short months', () => {
    const schedule = generateRentSchedule({
      startDate: d('2026-01-01'),
      endDate: d('2026-04-30'),
      monthlyRent: 1_000_000,
      dueDay: 31,
    });
    expect(schedule.map((s) => s.dueDate.toISOString().slice(0, 10))).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
  });

  it('bills the first month on the start date when the due day already passed', () => {
    const [first] = generateRentSchedule({
      startDate: d('2026-03-15'),
      endDate: d('2026-06-30'),
      monthlyRent: 1_000_000,
      dueDay: 1,
    });
    expect(first!.dueDate.toISOString().slice(0, 10)).toBe('2026-03-15');
  });

  it('applies the annual increase on every contract anniversary', () => {
    const schedule = generateRentSchedule({
      startDate: d('2026-06-01'),
      endDate: d('2029-05-31'),
      monthlyRent: 2_000_000,
      dueDay: 1,
      annualIncreasePercent: 30,
    });
    expect(schedule).toHaveLength(36);
    expect(schedule[11]!.amount).toBe(2_000_000);
    expect(schedule[12]).toMatchObject({ period: '2027-06', amount: 2_600_000, contractYear: 1 });
    expect(schedule[24]).toMatchObject({ period: '2028-06', amount: 3_380_000, contractYear: 2 });
  });

  it('rounds yearly increases to whole kuruş', () => {
    expect(rentForContractYear(1_234_567, 33.33, 1)).toBe(1_646_048);
    expect(Number.isInteger(rentForContractYear(999_999, 17.77, 3))).toBe(true);
  });

  it('rejects invalid input', () => {
    const base = { startDate: d('2026-01-01'), endDate: d('2026-12-31'), monthlyRent: 1_000_000, dueDay: 5 };
    expect(() => generateRentSchedule({ ...base, monthlyRent: 1000.5 })).toThrow(/kuruş/);
    expect(() => generateRentSchedule({ ...base, dueDay: 0 })).toThrow(/dueDay/);
    expect(() => generateRentSchedule({ ...base, endDate: d('2025-12-31') })).toThrow(/endDate/);
    expect(() => generateRentSchedule({ ...base, annualIncreasePercent: -5 })).toThrow(/negative/);
  });

  it('knows leap years', () => {
    expect(daysInMonth(2028, 1)).toBe(29);
    expect(daysInMonth(2027, 1)).toBe(28);
  });
});
