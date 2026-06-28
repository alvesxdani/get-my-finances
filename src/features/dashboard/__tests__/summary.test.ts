import { computeInvoiceSummary } from '../utils/summary';
import type { Card, Expense } from '@/shared/types';

const azul: Card = {
  id: 'azul', name: 'Azul', brand: 'Visa', last4: '1675',
  color: '#1593D8', closingDay: 19, dueDay: 25, limit: 10000,
};

const makeExpense = (overrides: Partial<Expense>): Expense => ({
  id: '1', date: '2026-06-22', title: 'Test', categoryId: 'outros',
  amount: 100, cardId: 'azul', createdAt: new Date(), ...overrides,
});

// Hoje = 27/06/2026 → fatura aberta do Azul: 20/06 → 19/07.
const now = new Date(2026, 5, 27);

describe('computeInvoiceSummary', () => {
  it('soma as faturas abertas e conta parcela (não o valor cheio)', () => {
    const expenses = [
      makeExpense({ id: '1', date: '2026-06-22', amount: 100 }),
      makeExpense({ id: '2', date: '2026-06-20', amount: 1000, installments: { count: 10, current: 1 } }),
      makeExpense({ id: '3', date: '2026-05-10', amount: 500 }), // fatura anterior
    ];
    const { invoiceTotal, items } = computeInvoiceSummary([azul], expenses, now);
    expect(invoiceTotal).toBeCloseTo(200); // 100 + 100 (parcela de 1000/10)
    expect(items).toHaveLength(2);
  });

  it('ignora despesas sem cartão', () => {
    const expenses = [makeExpense({ id: '1', date: '2026-06-22', amount: 100, cardId: null })];
    const { invoiceTotal } = computeInvoiceSummary([azul], expenses, now);
    expect(invoiceTotal).toBe(0);
  });

  it('aplica a divisão sobre o valor da parcela, não sobre o total', () => {
    const expenses = [
      makeExpense({
        id: '1', date: '2026-06-20', amount: 1000,
        installments: { count: 10, current: 1 },
        split: { type: 'equal', members: ['ana'] },
      }),
    ];
    const { invoiceTotal, owedTotal, yourPart, owedMap } = computeInvoiceSummary([azul], expenses, now);
    // Parcela = 100; dividida igualmente: ana 50, você 50.
    expect(invoiceTotal).toBeCloseTo(100);
    expect(owedMap['ana']).toBeCloseTo(50);
    expect(owedTotal).toBeCloseTo(50);
    expect(yourPart).toBeCloseTo(50);
  });

  it('escala divisão personalizada de compra parcelada pela parcela (regressão)', () => {
    // Daniel deve os R$ 943,50 cheios da compra; na fatura entra só a parcela.
    const expenses = [
      makeExpense({
        id: '1', date: '2026-06-20', amount: 943.5,
        installments: { count: 10, current: 1 },
        split: { type: 'custom', members: ['daniel'], custom: { daniel: 943.5 } },
      }),
    ];
    const { invoiceTotal, owedTotal, yourPart, owedMap } = computeInvoiceSummary([azul], expenses, now);
    expect(invoiceTotal).toBeCloseTo(94.35);
    expect(owedMap['daniel']).toBeCloseTo(94.35); // não 943,50
    expect(owedTotal).toBeCloseTo(94.35);
    expect(yourPart).toBeCloseTo(0); // nunca negativo
  });

  it('owedTotal nunca passa do total da fatura (yourPart >= 0)', () => {
    const expenses = [
      makeExpense({ id: '1', date: '2026-06-22', amount: 47.5, split: { type: 'full', members: ['renan'] } }),
      makeExpense({ id: '2', date: '2026-06-22', amount: 151.14, split: { type: 'equal', members: ['ana'] } }),
      makeExpense({
        id: '3', date: '2026-06-20', amount: 943.5,
        installments: { count: 10, current: 1 },
        split: { type: 'custom', members: ['daniel'], custom: { daniel: 943.5 } },
      }),
    ];
    const { invoiceTotal, owedTotal, yourPart } = computeInvoiceSummary([azul], expenses, now);
    expect(invoiceTotal).toBeCloseTo(292.99);
    expect(owedTotal).toBeLessThanOrEqual(invoiceTotal + 1e-9);
    expect(yourPart).toBeGreaterThanOrEqual(0);
    expect(yourPart).toBeCloseTo(75.57); // sua metade do carrefour
  });

  it('sem cartões, retorna zeros', () => {
    const expenses = [makeExpense({ id: '1', amount: 100 })];
    const { invoiceTotal, owedTotal, yourPart } = computeInvoiceSummary([], expenses, now);
    expect(invoiceTotal).toBe(0);
    expect(owedTotal).toBe(0);
    expect(yourPart).toBe(0);
  });
});
