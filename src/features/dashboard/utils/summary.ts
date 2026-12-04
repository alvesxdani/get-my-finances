import type { Card, Expense } from '@/shared/types';
import {
  anchoredInvoiceIndex,
  getCardInvoiceItems,
  type CardInvoiceItem,
} from '@/features/cards/utils/cardInvoice';
import { calculateSplit } from '@/features/expenses/utils/splitCalc';

export interface InvoiceSummary {
  /** Itens que compõem as faturas abertas de todos os cartões. */
  items: CardInvoiceItem[];
  /** Soma das faturas abertas (igual à aba Cartões). */
  invoiceTotal: number;
  /** Quanto cada pessoa te deve dentro dessas faturas. */
  owedMap: Record<string, number>;
  /** Total que te devem ("Você recebe"). */
  owedTotal: number;
  /** O que sobra para você pagar: fatura − o que te devem. */
  yourPart: number;
}

/**
 * Resumo das faturas abertas: soma a fatura de cada cartão (ciclo de fechamento
 * + apenas a parcela do mês das compras parceladas) e aplica as divisões sobre o
 * valor que efetivamente entra na fatura.
 */
export function computeInvoiceSummary(
  cards: Card[],
  expenses: Expense[],
  now: Date = new Date(),
): InvoiceSummary {
  const items = cards.flatMap((card) => getCardInvoiceItems(card, expenses, now));
  const invoiceTotal = items.reduce((s, it) => s + it.amount, 0);

  const owedMap: Record<string, number> = {};
  let owedTotal = 0;
  for (const { expense, amount } of items) {
    if (!expense.split || !expense.amount) continue;
    // A divisão é definida sobre o valor TOTAL da compra. Na fatura entra só a
    // parte que cabe nesta parcela, então escalamos pela fração da parcela
    // (1/nº de parcelas para compras parceladas; 1 para compras à vista).
    // Linhas ancoradas (`invoiceKey`) já são o valor desta fatura: fator 1.
    const factor = anchoredInvoiceIndex(expense) !== undefined ? 1 : amount / expense.amount;
    const { perPerson } = calculateSplit(expense.amount, expense.split);
    for (const [personId, value] of Object.entries(perPerson)) {
      const share = value * factor;
      owedMap[personId] = (owedMap[personId] ?? 0) + share;
      owedTotal += share;
    }
  }

  return { items, invoiceTotal, owedMap, owedTotal, yourPart: invoiceTotal - owedTotal };
}
