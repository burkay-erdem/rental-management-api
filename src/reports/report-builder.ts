/** Pure aggregation for the income / expense report. */

export interface IncomeEntry {
  date: Date;
  amount: number;
}

export interface ExpenseEntry {
  date: Date;
  amount: number;
  category: string;
}

export interface MonthlyRow {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  net: number;
}

export interface IncomeExpenseReport {
  year: number;
  months: MonthlyRow[];
  totals: { income: number; expense: number; net: number };
  expensesByCategory: Record<string, number>;
}

function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function buildIncomeExpenseReport(
  year: number,
  income: IncomeEntry[],
  expenses: ExpenseEntry[],
): IncomeExpenseReport {
  const rows = new Map<string, MonthlyRow>();
  for (let m = 1; m <= 12; m++) {
    const key = `${year}-${String(m).padStart(2, '0')}`;
    rows.set(key, { month: key, income: 0, expense: 0, net: 0 });
  }

  const expensesByCategory: Record<string, number> = {};

  for (const i of income) {
    const row = rows.get(monthKey(i.date));
    if (row) row.income += i.amount;
  }
  for (const e of expenses) {
    const row = rows.get(monthKey(e.date));
    if (!row) continue;
    row.expense += e.amount;
    expensesByCategory[e.category] = (expensesByCategory[e.category] ?? 0) + e.amount;
  }

  const months = [...rows.values()].map((r) => ({ ...r, net: r.income - r.expense }));
  const totals = months.reduce(
    (acc, r) => ({ income: acc.income + r.income, expense: acc.expense + r.expense, net: acc.net + r.net }),
    { income: 0, expense: 0, net: 0 },
  );

  return { year, months, totals, expensesByCategory };
}

/** Share of rent due up to `asOf` that has actually been collected, 0..1. */
export function collectionRate(installments: { amount: number; paidAmount: number; dueDate: Date }[], asOf: Date): number {
  const due = installments.filter((i) => i.dueDate <= asOf);
  const expected = due.reduce((s, i) => s + i.amount, 0);
  if (expected === 0) return 1;
  const collected = due.reduce((s, i) => s + Math.min(i.paidAmount, i.amount), 0);
  return Math.round((collected / expected) * 10_000) / 10_000;
}
