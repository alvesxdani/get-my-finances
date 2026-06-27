import type { InvoicePeriod } from '@/shared/types';

const MONTH_NAMES_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function formatInvoiceKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getExpenseInvoiceKey(date: string): string {
  return date.slice(0, 7); // YYYY-MM
}

export function generateInvoicePeriods(monthsBack = 6): InvoicePeriod[] {
  const now = new Date();
  const periods: InvoicePeriod[] = [];

  for (let i = 0; i <= monthsBack; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const key = formatInvoiceKey(d);
    const label = i === 0
      ? 'Atual'
      : `${MONTH_NAMES_SHORT[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`;

    periods.push({ label, key, start, end });
  }

  return periods;
}

export function getCurrentInvoiceKey(): string {
  return formatInvoiceKey(new Date());
}
