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
    const ids = result.map((e) => e.id);
    expect(ids).toContain('1');
    expect(ids).toContain('2');
    expect(ids).toContain('4');
    expect(ids).not.toContain('3');
  });

  it('filters by previous month', () => {
    const result = filterExpenses(EXPENSES, [], '2026-05', null, '', now);
    expect(result.map((e) => e.id)).toEqual(['3']);
  });

  it('filters by search text (case-insensitive)', () => {
    const result = filterExpenses(EXPENSES, [], '0', null, 'uber', now);
    expect(result.map((e) => e.id)).toEqual(['2']);
  });

  it('filters by person', () => {
    const result = filterExpenses(EXPENSES, [], '0', 'ana', '', now);
    expect(result.map((e) => e.id)).toEqual(['4']);
  });

  it('computes total correctly', () => {
    const result = filterExpenses(EXPENSES, [], '0', null, '', now);
    const total = result.reduce((s, e) => s + e.amount, 0);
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
    expect(filterExpenses([spotify], [azul], '2026-07', null, '', now)).toEqual([spotify]);
  });
});
