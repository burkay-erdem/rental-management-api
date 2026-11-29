import { buildIncomeExpenseReport, collectionRate } from '../src/reports/report-builder.js';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe('buildIncomeExpenseReport', () => {
  const report = buildIncomeExpenseReport(
    2026,
    [
      { date: d('2026-01-05'), amount: 2_500_000 },
      { date: d('2026-01-20'), amount: 500_000 },
      { date: d('2026-02-05'), amount: 2_500_000 },
      { date: d('2025-12-31'), amount: 9_999_999 }, // other year, ignored
    ],
    [
      { date: d('2026-01-10'), amount: 150_000, category: 'dues' },
      { date: d('2026-02-10'), amount: 150_000, category: 'dues' },
      { date: d('2026-02-15'), amount: 800_000, category: 'maintenance' },
    ],
  );

  it('always returns 12 months', () => {
    expect(report.months).toHaveLength(12);
    expect(report.months[11]).toEqual({ month: '2026-12', income: 0, expense: 0, net: 0 });
  });

  it('sums income and expenses per month', () => {
    expect(report.months[0]).toEqual({ month: '2026-01', income: 3_000_000, expense: 150_000, net: 2_850_000 });
    expect(report.months[1]).toEqual({ month: '2026-02', income: 2_500_000, expense: 950_000, net: 1_550_000 });
  });

  it('computes totals and category breakdown', () => {
    expect(report.totals).toEqual({ income: 5_500_000, expense: 1_100_000, net: 4_400_000 });
    expect(report.expensesByCategory).toEqual({ dues: 300_000, maintenance: 800_000 });
  });
});

describe('collectionRate', () => {
  it('only counts installments due by the given date', () => {
    const rate = collectionRate(
      [
        { amount: 100, paidAmount: 100, dueDate: d('2026-01-05') },
        { amount: 100, paidAmount: 50, dueDate: d('2026-02-05') },
        { amount: 100, paidAmount: 0, dueDate: d('2026-03-05') },
      ],
      d('2026-02-28'),
    );
    expect(rate).toBe(0.75);
  });

  it('is 1 when nothing is due yet', () => {
    expect(collectionRate([], d('2026-01-01'))).toBe(1);
  });
});
