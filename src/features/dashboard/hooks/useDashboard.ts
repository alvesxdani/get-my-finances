import { useMemo } from 'react';
import type { Category, Expense, Person } from '@/shared/types';
import { getCurrentInvoiceKey, getExpenseInvoiceKey } from '@/features/expenses/utils/invoicePeriod';
import { getTotalOwed } from '@/features/expenses/utils/splitCalc';

export function useDashboard(
  expenses: Expense[],
  categories: Category[],
  people: Person[],
) {
  const currentKey = getCurrentInvoiceKey();

  const currentExpenses = useMemo(
    () => expenses.filter((e) => getExpenseInvoiceKey(e.date) === currentKey),
    [expenses, currentKey],
  );

  const invoiceTotal = useMemo(
    () => currentExpenses.reduce((s, e) => s + e.amount, 0),
    [currentExpenses],
  );

  const owedMap = useMemo(() => getTotalOwed(expenses), [expenses]);

  const owedTotal = useMemo(
    () => Object.values(owedMap).reduce((s, v) => s + v, 0),
    [owedMap],
  );

  const yourPart = useMemo(() => invoiceTotal - owedTotal, [invoiceTotal, owedTotal]);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const e of currentExpenses) {
      map[e.categoryId] = (map[e.categoryId] ?? 0) + e.amount;
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const max = entries[0]?.[1] ?? 1;
    return entries.map(([catId, amt]) => {
      const cat = categories.find((c) => c.id === catId);
      return {
        catId,
        label: cat?.label ?? 'Outros',
        icon: cat?.icon ?? 'shape-outline',
        color: cat?.color ?? '#5B6472',
        amount: amt,
        pct: Math.round((amt / max) * 100),
      };
    });
  }, [currentExpenses, categories]);

  const owedPeople = useMemo(
    () =>
      Object.entries(owedMap)
        .filter(([, v]) => v > 0)
        .map(([personId, amount]) => {
          const p = people.find((x) => x.id === personId);
          return { person: p, amount };
        })
        .filter((x) => x.person),
    [owedMap, people],
  );

  const recent = useMemo(() => currentExpenses.slice(0, 5), [currentExpenses]);

  return { invoiceTotal, owedTotal, yourPart, byCategory, owedPeople, recent, currentKey };
}
