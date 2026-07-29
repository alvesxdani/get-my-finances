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
