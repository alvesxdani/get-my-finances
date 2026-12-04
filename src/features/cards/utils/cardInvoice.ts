import type { Card, Expense } from '@/shared/types';

/**
 * Índice sequencial (ano * 12 + mês) da fatura em que uma data cai, com base no
 * dia de fechamento. Compras feitas até o dia do fechamento entram na fatura que
 * fecha naquele mês; depois disso, entram na fatura do mês seguinte.
 */
export function invoiceIndexOfDate(date: Date, closingDay: number): number {
  const idx = date.getFullYear() * 12 + date.getMonth();
  return date.getDate() > closingDay ? idx + 1 : idx;
}

const INVOICE_KEY_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** `true` se `key` é uma competência válida no formato "YYYY-MM". */
export function isInvoiceKey(key: unknown): key is string {
  return typeof key === 'string' && INVOICE_KEY_RE.test(key);
}

/** "YYYY-MM" → índice sequencial (ano * 12 + mês), o mesmo de `invoiceIndexOfDate`. */
export function invoiceKeyToIndex(key: string): number {
  const [year, month] = key.split('-').map(Number);
  return year * 12 + (month - 1);
}

/** Índice sequencial → "YYYY-MM". */
export function indexToInvoiceKey(idx: number): string {
  const year = Math.floor(idx / 12);
  const month = ((idx % 12) + 12) % 12;
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

/**
 * Índice da fatura em que uma linha "ancorada" (importada do banco, com
 * `invoiceKey`) cai. `undefined` para lançamentos manuais, que seguem a
 * projeção por `closingDay` + parcelas.
 */
export function anchoredInvoiceIndex(expense: Pick<Expense, 'invoiceKey'>): number | undefined {
  return isInvoiceKey(expense.invoiceKey) ? invoiceKeyToIndex(expense.invoiceKey) : undefined;
}

export interface CardInvoiceItem {
  expense: Expense;
  /** Valor que entra NESTA fatura (a parcela, se for parcelado). */
  amount: number;
}

/**
 * Itens da fatura aberta de um cartão.
 *
 * - Compras à vista entram inteiras na fatura em que caem.
 * - Compras parceladas entram com o valor de UMA parcela (total ÷ nº de
 *   parcelas) em cada fatura que a parcela ocupa, a partir da compra.
 * - Linhas ancoradas (`invoiceKey`, vindas do banco) entram só na competência
 *   indicada, com o valor cheio, e não projetam parcelas: o banco já entrega
 *   cada parcela como uma linha própria.
 */
export function getCardInvoiceItems(
  card: Card,
  expenses: Expense[],
  now: Date = new Date(),
): CardInvoiceItem[] {
  const currentInvoiceIndex = invoiceIndexOfDate(now, card.closingDay);
  const items: CardInvoiceItem[] = [];

  for (const e of expenses) {
    if (e.cardId !== card.id) continue;

    const anchoredIndex = anchoredInvoiceIndex(e);
    if (anchoredIndex !== undefined) {
      if (anchoredIndex === currentInvoiceIndex) items.push({ expense: e, amount: e.amount });
      continue;
    }

    const purchaseDate = new Date(e.date + 'T12:00:00');
    const purchaseIndex = invoiceIndexOfDate(purchaseDate, card.closingDay);

    if (e.installments && e.installments.count > 1) {
      const { count, current } = e.installments;
      // A data da compra ancora a parcela `current`; a 1ª parcela cai
      // `current - 1` faturas antes dela.
      const firstIndex = purchaseIndex - (current - 1);
      if (currentInvoiceIndex >= firstIndex && currentInvoiceIndex < firstIndex + count) {
        items.push({ expense: e, amount: e.amount / count });
      }
    } else if (purchaseIndex === currentInvoiceIndex) {
      items.push({ expense: e, amount: e.amount });
    }
  }

  return items;
}

/** Total da fatura aberta de um cartão. */
export function getCardInvoiceTotal(
  card: Card,
  expenses: Expense[],
  now: Date = new Date(),
): number {
  return getCardInvoiceItems(card, expenses, now).reduce((sum, it) => sum + it.amount, 0);
}
