import {
  getExpenseInvoiceSlice,
  generateInvoicePeriods,
  getCurrentInvoiceKey,
} from '../utils/invoicePeriod';
import type { Card, Expense } from '@/shared/types';

const azul: Card = {
  id: 'azul',
  name: 'Azul',
  brand: 'Visa',
  last4: '1675',
  color: '#2196F3',
  closingDay: 19,
  dueDay: 25,
  limit: 10000,
};

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e',
    date: '2026-06-01',
    title: 'x',
    categoryId: 'cat',
    amount: 0,
    cardId: null,
    createdAt: new Date(),
    ...partial,
  };
}

describe('getExpenseInvoiceSlice', () => {
  it('despesa sem cartão usa o mês-calendário', () => {
    const now = new Date(2026, 6, 29); // 29/07/2026
    expect(getExpenseInvoiceSlice(expense({ date: '2026-07-15', amount: 50 }), [], '0', now)).toEqual({ amount: 50 });
    expect(getExpenseInvoiceSlice(expense({ date: '2026-06-15', amount: 50 }), [], '0', now)).toBeUndefined();
    expect(getExpenseInvoiceSlice(expense({ date: '2026-06-15', amount: 50 }), [], '2026-06', now)).toEqual({ amount: 50 });
  });

  it('despesa em cartão cuja fatura já fechou não conta como "atual", e sim no mês em que a fatura fechou', () => {
    // Hoje = 29/07/2026. Cartão Azul fecha dia 19: a fatura de julho já
    // fechou (19/07), a fatura aberta agora é a que fecha em 19/08.
    const now = new Date(2026, 6, 29);
    const spotify = expense({ date: '2026-07-08', cardId: 'azul', amount: 40.9 });
    expect(getExpenseInvoiceSlice(spotify, [azul], getCurrentInvoiceKey(), now)).toBeUndefined();
    expect(getExpenseInvoiceSlice(spotify, [azul], '2026-07', now)).toEqual({ amount: 40.9 });
  });

  it('despesa em cartão ainda dentro da fatura aberta conta como "atual"', () => {
    // Compra em 25/07, depois do fechamento (19/07) → já é fatura de agosto,
    // que é a fatura aberta em 29/07.
    const now = new Date(2026, 6, 29);
    const compra = expense({ date: '2026-07-25', cardId: 'azul', amount: 100 });
    expect(getExpenseInvoiceSlice(compra, [azul], getCurrentInvoiceKey(), now)).toEqual({ amount: 100 });
  });

  it('compra parcelada aparece em cada fatura que ocupa, com o valor de 1 parcela', () => {
    // Regressão: compra de 943,50 em 10x feita em 20/jun (Azul, fecha dia
    // 19) — a 1ª parcela cai na fatura que fechou em julho; a 2ª cai na
    // fatura de agosto, que hoje (29/jul) já é a "Atual".
    const now = new Date(2026, 6, 29);
    const teclado = expense({
      date: '2026-06-20',
      cardId: 'azul',
      amount: 943.5,
      installments: { count: 10, current: 1 },
    });

    const julSlice = getExpenseInvoiceSlice(teclado, [azul], '2026-07', now);
    expect(julSlice?.amount).toBeCloseTo(94.35);
    expect(julSlice?.installmentAt).toBe(1);

    const atualSlice = getExpenseInvoiceSlice(teclado, [azul], getCurrentInvoiceKey(), now);
    expect(atualSlice?.amount).toBeCloseTo(94.35);
    expect(atualSlice?.installmentAt).toBe(2);

    expect(getExpenseInvoiceSlice(teclado, [azul], '2026-06', now)).toBeUndefined();
  });

  it('parcelamento já quitado não aparece na fatura aberta', () => {
    const now = new Date(2026, 6, 29);
    const quitado = expense({
      date: '2026-01-10',
      cardId: 'azul',
      amount: 200,
      installments: { count: 2, current: 1 },
    });
    expect(getExpenseInvoiceSlice(quitado, [azul], getCurrentInvoiceKey(), now)).toBeUndefined();
  });
});

describe('generateInvoicePeriods', () => {
  it('returns monthsBack+1 periods', () => {
    const periods = generateInvoicePeriods(6);
    expect(periods).toHaveLength(7);
  });

  it('first period is labeled "Atual" and keyed "0"', () => {
    const periods = generateInvoicePeriods(3);
    expect(periods[0].label).toBe('Atual');
    expect(periods[0].key).toBe('0');
  });

  it('each period has key, label, start, end', () => {
    const periods = generateInvoicePeriods(1);
    for (const p of periods) {
      expect(p.key).toMatch(/^(0|\d{4}-\d{2})$/);
      expect(p.label).toBeTruthy();
      expect(p.start).toBeInstanceOf(Date);
      expect(p.end).toBeInstanceOf(Date);
    }
  });

  it('segundo chip é o mês-calendário corrente (não pula pro mês anterior)', () => {
    // Hoje = 29/07/2026: "Atual" é a fatura aberta (card-aware), mas o
    // mês-calendário de julho ainda merece seu próprio chip "Jul/26", já
    // que faturas que fecharam este mês (ex: dia 19) caem nele.
    const now = new Date(2026, 6, 29);
    const periods = generateInvoicePeriods(3, now);
    expect(periods.map((p) => p.label)).toEqual(['Atual', 'Jul/26', 'Jun/26', 'Mai/26']);
    expect(periods.map((p) => p.key)).toEqual(['0', '2026-07', '2026-06', '2026-05']);
  });

  it('periods are in descending order (newest first)', () => {
    const periods = generateInvoicePeriods(3);
    for (let i = 0; i < periods.length - 1; i++) {
      expect(periods[i].start >= periods[i + 1].start).toBe(true);
    }
  });
});

describe('getCurrentInvoiceKey', () => {
  it('is always "0" (fatura ainda aberta)', () => {
    expect(getCurrentInvoiceKey()).toBe('0');
  });
});
