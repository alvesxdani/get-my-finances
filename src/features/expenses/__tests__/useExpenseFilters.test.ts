import { filterExpenses } from '../hooks/useExpenseFilters';
import type { Expense } from '@/shared/types';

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
  it('filters by invoice key (June 2026)', () => {
    const result = filterExpenses(EXPENSES, '2026-06', null, '');
    const ids = result.map((e) => e.id);
    expect(ids).toContain('1');
    expect(ids).toContain('2');
    expect(ids).toContain('4');
    expect(ids).not.toContain('3');
  });

  it('filters by previous month', () => {
    const result = filterExpenses(EXPENSES, '2026-05', null, '');
    expect(result.map((e) => e.id)).toEqual(['3']);
  });

  it('filters by search text (case-insensitive)', () => {
    const result = filterExpenses(EXPENSES, '2026-06', null, 'uber');
    expect(result.map((e) => e.id)).toEqual(['2']);
  });

  it('filters by person', () => {
    const result = filterExpenses(EXPENSES, '2026-06', 'ana', '');
    expect(result.map((e) => e.id)).toEqual(['4']);
  });

  it('computes total correctly', () => {
    const result = filterExpenses(EXPENSES, '2026-06', null, '');
    const total = result.reduce((s, e) => s + e.amount, 0);
    expect(total).toBeCloseTo(300);
  });
});
