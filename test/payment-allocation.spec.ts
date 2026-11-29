import { allocatePayment, daysLate, deriveStatus } from '../src/payments/payment-allocation.js';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

const installments = [
  { id: 'feb', dueDate: d('2026-02-05'), amount: 1_000_000, paidAmount: 0 },
  { id: 'jan', dueDate: d('2026-01-05'), amount: 1_000_000, paidAmount: 400_000 },
  { id: 'mar', dueDate: d('2026-03-05'), amount: 1_000_000, paidAmount: 0 },
];

describe('allocatePayment', () => {
  it('pays the oldest installment first', () => {
    const result = allocatePayment(installments, 1_000_000);
    expect(result).toEqual({
      allocations: [
        { installmentId: 'jan', amount: 600_000 },
        { installmentId: 'feb', amount: 400_000 },
      ],
      unallocated: 0,
    });
  });

  it('keeps the surplus as unallocated', () => {
    const result = allocatePayment(installments, 3_000_000);
    expect(result.allocations.reduce((s, a) => s + a.amount, 0)).toBe(2_600_000);
    expect(result.unallocated).toBe(400_000);
  });

  it('skips installments that are already fully paid', () => {
    const result = allocatePayment([{ id: 'x', dueDate: d('2026-01-01'), amount: 100, paidAmount: 100 }], 50);
    expect(result).toEqual({ allocations: [], unallocated: 50 });
  });

  it('rejects non-integer or non-positive amounts', () => {
    expect(() => allocatePayment(installments, 0)).toThrow();
    expect(() => allocatePayment(installments, 10.5)).toThrow();
  });
});

describe('deriveStatus', () => {
  const inst = { amount: 1_000_000, paidAmount: 0, dueDate: d('2026-01-05') };

  it('is paid when fully covered, even if late', () => {
    expect(deriveStatus({ ...inst, paidAmount: 1_000_000 }, d('2026-03-01'))).toBe('paid');
  });

  it('respects the grace period', () => {
    expect(deriveStatus(inst, d('2026-01-08'), 5)).toBe('pending');
    expect(deriveStatus(inst, d('2026-01-11'), 5)).toBe('overdue');
  });

  it('is partial when something was paid and it is not late yet', () => {
    expect(deriveStatus({ ...inst, paidAmount: 1 }, d('2026-01-01'))).toBe('partial');
  });
});

describe('daysLate', () => {
  it('counts whole days and never goes negative', () => {
    expect(daysLate(d('2026-01-05'), d('2026-01-15'))).toBe(10);
    expect(daysLate(d('2026-01-05'), d('2026-01-01'))).toBe(0);
  });
});
