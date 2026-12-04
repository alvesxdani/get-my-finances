import type { Card, Expense, InvoicePeriod } from '@/shared/types';
import {
  anchoredInvoiceIndex,
  indexToInvoiceKey as indexToKey,
  invoiceIndexOfDate,
  invoiceKeyToIndex as keyToIndex,
} from '@/features/cards/utils/cardInvoice';

const MONTH_NAMES_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function calendarIndex(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

function cardOf(expense: Expense, cards: Card[]): Card | undefined {
  return expense.cardId ? cards.find((c) => c.id === expense.cardId) : undefined;
}

/** Índice de fatura em que a compra caiu (a 1ª parcela, se parcelada). */
function purchaseInvoiceIndex(expense: Expense, cards: Card[]): number {
  const card = cardOf(expense, cards);
  const purchaseDate = new Date(`${expense.date}T12:00:00`);
  return card ? invoiceIndexOfDate(purchaseDate, card.closingDay) : calendarIndex(purchaseDate);
}

/** Índice da fatura aberta agora, no ciclo do cartão desta despesa (ou mês-calendário, sem cartão). */
function currentInvoiceIndexFor(expense: Expense, cards: Card[], now: Date): number {
  const card = cardOf(expense, cards);
  return card ? invoiceIndexOfDate(now, card.closingDay) : calendarIndex(now);
}

export interface ExpenseInvoiceSlice {
  /** Valor que entra nesta fatura/período: a parcela, se a despesa for parcelada. */
  amount: number;
  /** Número da parcela (1-based) referente a este período, se a despesa for parcelada. */
  installmentAt?: number;
}

/**
 * Se esta despesa tem uma parcela dentro do período `key` ('0' = fatura ainda
 * aberta; senão "YYYY-MM"), retorna o valor dela nesse período — undefined
 * caso contrário. Uma compra parcelada pode "aparecer" em vários períodos, um
 * por parcela, cada um com o valor de 1 parcela (mesma regra de ciclo da tela
 * de Cartões); sem cartão, a despesa não parcela e só existe no mês-calendário
 * da compra.
 *
 * Linhas ancoradas (`invoiceKey`, vindas do banco) só existem na competência
 * indicada, com o valor cheio; `installmentAt` repete `installments.current`
 * apenas para exibição.
 */
export function getExpenseInvoiceSlice(
  expense: Expense,
  cards: Card[],
  key: string,
  now: Date = new Date(),
): ExpenseInvoiceSlice | undefined {
  const targetIdx = key === '0' ? currentInvoiceIndexFor(expense, cards, now) : keyToIndex(key);

  const anchoredIdx = anchoredInvoiceIndex(expense);
  if (anchoredIdx !== undefined) {
    if (targetIdx !== anchoredIdx) return undefined;
    return expense.installments && expense.installments.count > 1
      ? { amount: expense.amount, installmentAt: expense.installments.current }
      : { amount: expense.amount };
  }

  const purchaseIdx = purchaseInvoiceIndex(expense, cards);

  if (expense.installments && expense.installments.count > 1) {
    const { count, current } = expense.installments;
    // A data da compra ancora a parcela `current`; a 1ª parcela cai
    // `current - 1` faturas antes dela.
    const firstIdx = purchaseIdx - (current - 1);
    if (targetIdx < firstIdx || targetIdx >= firstIdx + count) return undefined;
    return { amount: expense.amount / count, installmentAt: targetIdx - firstIdx + 1 };
  }

  return targetIdx === purchaseIdx ? { amount: expense.amount } : undefined;
}

export function generateInvoicePeriods(monthsBack = 6, now: Date = new Date()): InvoicePeriod[] {
  const periods: InvoicePeriod[] = [];

  for (let i = 0; i <= monthsBack; i++) {
    // i=0 é "Atual" (especial); i=1 é o mês-calendário corrente (pode já ter
    // fatura fechada, ex: Jul/26 mesmo com hoje em julho); i=2 o anterior...
    const shift = i === 0 ? 0 : i - 1;
    const d = new Date(now.getFullYear(), now.getMonth() - shift, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const label = i === 0
      ? 'Atual'
      : `${MONTH_NAMES_SHORT[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`;
    const key = i === 0 ? '0' : indexToKey(d.getFullYear() * 12 + d.getMonth());

    periods.push({ label, key, start, end });
  }

  return periods;
}

export function getCurrentInvoiceKey(): string {
  return '0';
}
