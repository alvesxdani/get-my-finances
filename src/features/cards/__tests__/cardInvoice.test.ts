import { getCardInvoiceTotal, getCardInvoiceItems } from '../utils/cardInvoice';
import type { Card, Expense } from '@/shared/types';

const card: Card = {
  id: 'c1',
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
    cardId: 'c1',
    createdAt: new Date(),
    ...partial,
  };
}

describe('getCardInvoiceTotal', () => {
  // Hoje = 27/06/2026: já passamos do fechamento (dia 19),
  // então a fatura aberta é de 20/06 → 19/07.
  const now = new Date(2026, 5, 27);

  it('soma despesas que caem na fatura aberta', () => {
    const expenses = [
      expense({ id: '1', date: '2026-06-20', amount: 100 }), // primeiro dia da fatura
      expense({ id: '2', date: '2026-06-27', amount: 50 }),
      expense({ id: '3', date: '2026-07-19', amount: 30 }), // último dia da fatura
    ];
    expect(getCardInvoiceTotal(card, expenses, now)).toBeCloseTo(180);
  });

  it('ignora despesas da fatura anterior (até o dia do fechamento)', () => {
    const expenses = [
      expense({ id: '1', date: '2026-06-19', amount: 100 }), // fechou nesta data
      expense({ id: '2', date: '2026-05-25', amount: 200 }),
    ];
    expect(getCardInvoiceTotal(card, expenses, now)).toBe(0);
  });

  it('ignora despesas da próxima fatura (após o fechamento)', () => {
    const expenses = [expense({ id: '1', date: '2026-07-20', amount: 100 })];
    expect(getCardInvoiceTotal(card, expenses, now)).toBe(0);
  });

  it('ignora despesas de outros cartões', () => {
    const expenses = [expense({ id: '1', date: '2026-06-25', amount: 100, cardId: 'outro' })];
    expect(getCardInvoiceTotal(card, expenses, now)).toBe(0);
  });

  it('ignora despesas sem cartão', () => {
    const expenses = [expense({ id: '1', date: '2026-06-25', amount: 100, cardId: null })];
    expect(getCardInvoiceTotal(card, expenses, now)).toBe(0);
  });

  it('antes do fechamento do mês, usa a fatura do mês anterior', () => {
    // Hoje = 10/06/2026: ainda não fechou (dia 19),
    // fatura aberta é de 20/05 → 19/06.
    const before = new Date(2026, 5, 10);
    const expenses = [
      expense({ id: '1', date: '2026-05-20', amount: 100 }),
      expense({ id: '2', date: '2026-06-19', amount: 40 }),
      expense({ id: '3', date: '2026-06-20', amount: 999 }), // já é a próxima fatura
    ];
    expect(getCardInvoiceTotal(card, expenses, before)).toBeCloseTo(140);
  });

  it('lida com virada de ano', () => {
    // Hoje = 27/12/2026: fatura aberta de 20/12/2026 → 19/01/2027.
    const dec = new Date(2026, 11, 27);
    const expenses = [
      expense({ id: '1', date: '2026-12-25', amount: 100 }),
      expense({ id: '2', date: '2027-01-19', amount: 60 }),
    ];
    expect(getCardInvoiceTotal(card, expenses, dec)).toBeCloseTo(160);
  });

  it('conta apenas o valor de uma parcela, não o total', () => {
    // Teclado 943,50 em 10x comprado em 20/06 (1ª parcela na fatura atual).
    const expenses = [
      expense({ id: '1', date: '2026-06-20', amount: 943.5, installments: { count: 10, current: 1 } }),
      expense({ id: '2', date: '2026-06-22', amount: 47.5 }),
    ];
    expect(getCardInvoiceTotal(card, expenses, now)).toBeCloseTo(94.35 + 47.5);
  });

  it('inclui a parcela de uma compra parcelada feita em fatura anterior', () => {
    // Compra de 10x em março; a fatura atual (jun/jul) é a 4ª parcela → ainda dentro das 10.
    const expenses = [
      expense({ id: '1', date: '2026-03-10', amount: 1000, installments: { count: 10, current: 1 } }),
    ];
    expect(getCardInvoiceTotal(card, expenses, now)).toBeCloseTo(100);
  });

  it('exclui parcelamento já quitado', () => {
    // Compra de 2x em jan; parcelas em jan e fev. Em jun já acabou.
    const expenses = [
      expense({ id: '1', date: '2026-01-10', amount: 200, installments: { count: 2, current: 1 } }),
    ];
    expect(getCardInvoiceTotal(card, expenses, now)).toBe(0);
  });
});

describe('getCardInvoiceItems', () => {
  const now = new Date(2026, 5, 27);

  it('retorna cada lançamento com o valor que entra na fatura', () => {
    const expenses = [
      expense({ id: '1', date: '2026-06-22', amount: 47.5 }),
      expense({ id: '2', date: '2026-06-20', amount: 943.5, installments: { count: 10, current: 1 } }),
      expense({ id: '3', date: '2026-05-10', amount: 500 }), // fatura anterior
    ];
    const items = getCardInvoiceItems(card, expenses, now);
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.expense.id === '1')?.amount).toBeCloseTo(47.5);
    expect(items.find((i) => i.expense.id === '2')?.amount).toBeCloseTo(94.35); // parcela
  });
});
