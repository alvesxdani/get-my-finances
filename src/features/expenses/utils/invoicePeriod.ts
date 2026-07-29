import type { Card, Expense, InvoicePeriod } from '@/shared/types';
import { invoiceIndexOfDate } from '@/features/cards/utils/cardInvoice';

const MONTH_NAMES_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function calendarIndex(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

function indexToKey(idx: number): string {
  const year = Math.floor(idx / 12);
  const month = ((idx % 12) + 12) % 12;
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

/** Índice de fatura de uma despesa: pelo ciclo do cartão, se houver, senão pelo mês-calendário. */
function expenseInvoiceIndex(expense: Expense, cards: Card[]): number {
  const card = expense.cardId ? cards.find((c) => c.id === expense.cardId) : undefined;
  const purchaseDate = new Date(`${expense.date}T12:00:00`);
  return card ? invoiceIndexOfDate(purchaseDate, card.closingDay) : calendarIndex(purchaseDate);
}

/** Índice da fatura "aberta agora" para uma despesa (mesmo cartão/regra que expenseInvoiceIndex). */
function currentInvoiceIndexFor(expense: Expense, cards: Card[], now: Date): number {
  const card = expense.cardId ? cards.find((c) => c.id === expense.cardId) : undefined;
  return card ? invoiceIndexOfDate(now, card.closingDay) : calendarIndex(now);
}

/**
 * Quantos ciclos de fatura atrás de hoje uma despesa está. Despesas em
 * cartão seguem o ciclo de fechamento do próprio cartão (mesma regra usada
 * na tela de Cartões); despesas sem cartão seguem o mês-calendário.
 */
export function getExpenseInvoiceOffset(expense: Expense, cards: Card[], now: Date = new Date()): number {
  return currentInvoiceIndexFor(expense, cards, now) - expenseInvoiceIndex(expense, cards);
}

/**
 * Chave da despesa: "0" se ela está na fatura ainda aberta (independente do
 * mês-calendário); caso contrário, o mês-calendário em que a fatura dela
 * fechou (ex: "2026-07"), pra bater com o chip "Jul/26" mesmo quando "hoje"
 * já está em julho e "Atual" aponta pra uma fatura de agosto.
 */
export function getExpenseInvoiceKey(expense: Expense, cards: Card[], now: Date = new Date()): string {
  if (getExpenseInvoiceOffset(expense, cards, now) === 0) return '0';
  return indexToKey(expenseInvoiceIndex(expense, cards));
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

/**
 * Mês (abreviado) em que a fatura do cartão que contém esta despesa fecha.
 * Pode diferir do mês da compra quando ela cai depois do dia de fechamento.
 */
export function getCardInvoiceMonthLabel(expense: Expense, card: Card): string {
  const purchaseDate = new Date(`${expense.date}T12:00:00`);
  const idx = invoiceIndexOfDate(purchaseDate, card.closingDay);
  return MONTH_NAMES_SHORT[((idx % 12) + 12) % 12];
}
