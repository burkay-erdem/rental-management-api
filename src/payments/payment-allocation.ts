/**
 * Pure payment logic: how a payment is spread over open installments and how
 * an installment's status is derived. Kept free of Mongoose so it can be unit-tested.
 */

export type InstallmentStatus = 'pending' | 'partial' | 'paid' | 'overdue';

export interface OpenInstallment {
  id: string;
  dueDate: Date;
  amount: number;
  paidAmount: number;
}

export interface Allocation {
  installmentId: string;
  amount: number;
}

export interface AllocationResult {
  allocations: Allocation[];
  /** Part of the payment that exceeded every open installment (credit / advance). */
  unallocated: number;
}

/**
 * Applies a payment to the oldest unpaid installments first, which is how
 * landlords and courts in Turkey usually treat partial rent payments.
 */
export function allocatePayment(installments: OpenInstallment[], amount: number): AllocationResult {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError('payment amount must be a positive integer (kuruş)');
  }

  const ordered = [...installments].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  const allocations: Allocation[] = [];
  let remaining = amount;

  for (const inst of ordered) {
    if (remaining === 0) break;
    const open = inst.amount - inst.paidAmount;
    if (open <= 0) continue;
    const applied = Math.min(open, remaining);
    allocations.push({ installmentId: inst.id, amount: applied });
    remaining -= applied;
  }

  return { allocations, unallocated: remaining };
}

/**
 * @param graceDays days after the due date before an unpaid installment counts as overdue
 */
export function deriveStatus(
  inst: Pick<OpenInstallment, 'amount' | 'paidAmount' | 'dueDate'>,
  today: Date,
  graceDays = 0,
): InstallmentStatus {
  if (inst.paidAmount >= inst.amount) return 'paid';
  const overdueFrom = new Date(inst.dueDate.getTime() + graceDays * 86_400_000);
  if (today > overdueFrom) return 'overdue';
  return inst.paidAmount > 0 ? 'partial' : 'pending';
}

export function daysLate(dueDate: Date, today: Date): number {
  return Math.max(0, Math.floor((today.getTime() - dueDate.getTime()) / 86_400_000));
}
