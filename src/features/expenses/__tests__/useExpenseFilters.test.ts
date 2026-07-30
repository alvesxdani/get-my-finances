import { filterExpenses } from '../hooks/useExpenseFilters';
import type { Card, Expense } from '@/shared/types';

const makeExpense = (overrides: Partial<Expense>): Expense => ({
  id: '1',
  date: '2026-06-15',
  title: 'Test',
  categoryId: 'food',
  amount: 100,
  cardId: null,
  createdAt: new Date(),
  ...overrides,
});

const EXPENSES: Expense[] = [
  makeExpense({ id: '1', date: '2026-06-10', title: 'Jantar', amount: 100 }),
  makeExpense({ id: '2', date: '2026-06-05', title: 'Uber', amount: 100 }),
  makeExpense({ id: '3', date: '2026-05-20', title: 'Mercado', amount: 100 }),
  makeExpense({ id: '4', date: '2026-06-01', title: 'Farmácia', amount: 100, split: { type: 'equal', members: ['ana'] } }),
];

describe('filterExpenses', () => {
  // "Hoje" fixo em junho/2026 para os offsets ('0' = junho, '1' = maio) serem
  // determinísticos independentemente da data real de execução dos testes.
  const now = new Date(2026, 5, 15);

  it('filters by invoice key (current month)', () => {
    const result = filterExpenses(EXPENSES, [], '0', null, '', now);
    const ids = result.map((f) => f.expense.id);
    expect(ids).toContain('1');
    expect(ids).toContain('2');
    expect(ids).toContain('4');
    expect(ids).not.toContain('3');
  });

  it('filters by previous month', () => {
    const result = filterExpenses(EXPENSES, [], '2026-05', null, '', now);
    expect(result.map((f) => f.expense.id)).toEqual(['3']);
  });

  it('filters by search text (case-insensitive)', () => {
    const result = filterExpenses(EXPENSES, [], '0', null, 'uber', now);
    expect(result.map((f) => f.expense.id)).toEqual(['2']);
  });

  it('filters by person', () => {
    const result = filterExpenses(EXPENSES, [], '0', 'ana', '', now);
    expect(result.map((f) => f.expense.id)).toEqual(['4']);
  });

  it('computes total correctly', () => {
    const result = filterExpenses(EXPENSES, [], '0', null, '', now);
    const total = result.reduce((s, f) => s + f.amount, 0);
    expect(total).toBeCloseTo(300);
  });
});

describe('filterExpenses com cartão (ciclo de fatura por closingDay)', () => {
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

  it('despesa de cartão com fatura já fechada não aparece em "Atual", e sim no chip do mês em que fechou', () => {
    // Regressão: fatura de julho do Azul fecha dia 19; em 29/07 já deveria
    // ter saído do filtro "Atual" (offset 0) e aparecer no chip "Jul/26".
    const now = new Date(2026, 6, 29);
    const spotify = makeExpense({ id: 's1', date: '2026-07-08', cardId: 'azul' });
    expect(filterExpenses([spotify], [azul], '0', null, '', now)).toEqual([]);
    expect(filterExpenses([spotify], [azul], '2026-07', null, '', now)).toEqual([{ expense: spotify, amount: spotify.amount }]);
  });

  it('compra parcelada aparece em "Atual" com a parcela correspondente, não só no mês da compra', () => {
    // Regressão: compra de 943,50 em 10x feita em 20/jun (Azul, fecha dia
    // 19). Hoje é 29/jul: a 1ª parcela já fechou em julho, mas a 2ª parcela
    // está na fatura aberta agora e deve aparecer em "Atual".
    const now = new Date(2026, 6, 29);
    const teclado = makeExpense({
      id: 't1',
      date: '2026-06-20',
      cardId: 'azul',
      amount: 943.5,
      installments: { count: 10, current: 1 },
    });

    const atual = filterExpenses([teclado], [azul], '0', null, '', now);
    expect(atual).toHaveLength(1);
    expect(atual[0].expense.id).toBe('t1');
    expect(atual[0].amount).toBeCloseTo(94.35);
    expect(atual[0].installmentAt).toBe(2);

    const julho = filterExpenses([teclado], [azul], '2026-07', null, '', now);
    expect(julho).toHaveLength(1);
    expect(julho[0].amount).toBeCloseTo(94.35);
    expect(julho[0].installmentAt).toBe(1);
  });
});
