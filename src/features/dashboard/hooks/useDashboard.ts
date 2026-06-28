import { useMemo } from 'react';
import type { Card, Category, Expense, Person } from '@/shared/types';
import { computeInvoiceSummary } from '../utils/summary';

export function useDashboard(
  expenses: Expense[],
  categories: Category[],
  people: Person[],
  cards: Card[],
) {
  const { items, invoiceTotal, owedMap, owedTotal, yourPart } = useMemo(
    () => computeInvoiceSummary(cards, expenses),
    [cards, expenses],
  );

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const { expense, amount } of items) {
      map[expense.categoryId] = (map[expense.categoryId] ?? 0) + amount;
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
  }, [items, categories]);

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

  // "Últimas despesas": as mais recentes (já vêm ordenadas por data desc).
  const recent = useMemo(() => expenses.slice(0, 5), [expenses]);

  return { invoiceTotal, owedTotal, yourPart, byCategory, owedPeople, recent, invoiceCount: items.length };
}
