import { useMemo } from 'react';
import type { Card, Expense } from '@/shared/types';
import { getExpenseInvoiceSlice, generateInvoicePeriods } from '../utils/invoicePeriod';
import { useAppData } from '@/shared/context/AppDataContext';

export interface FilteredExpense {
  expense: Expense;
  /** Valor que entra neste período: a parcela, se a despesa for parcelada. */
  amount: number;
  /** Número da parcela (1-based) referente a este período, se parcelada. */
  installmentAt?: number;
}

export function filterExpenses(
  expenses: Expense[],
  cards: Card[],
  invoiceKey: string,
  personId: string | null,
  search: string,
  now: Date = new Date(),
): FilteredExpense[] {
  const result: FilteredExpense[] = [];

  for (const expense of expenses) {
    const slice = getExpenseInvoiceSlice(expense, cards, invoiceKey, now);
    if (!slice) continue;
    if (personId && !expense.split?.members.includes(personId)) continue;
    if (search && !expense.title.toLowerCase().includes(search.toLowerCase())) continue;
    result.push({ expense, amount: slice.amount, installmentAt: slice.installmentAt });
  }

  return result;
}

export function useExpenseFilters(expenses: Expense[]) {
  const {
    cards,
    filterInvoiceKey: invoiceKey, setFilterInvoiceKey: setInvoiceKey,
    filterPersonId: personId, setFilterPersonId: setPersonId,
    filterSearch: search, setFilterSearch: setSearch,
  } = useAppData();

  const invoicePeriods = useMemo(() => generateInvoicePeriods(6), []);

  const filtered = useMemo(
    () => filterExpenses(expenses, cards, invoiceKey, personId, search),
    [expenses, cards, invoiceKey, personId, search],
  );

  const total = useMemo(() => filtered.reduce((s, f) => s + f.amount, 0), [filtered]);

  return {
    filtered,
    total,
    invoiceKey,
    setInvoiceKey,
    personId,
    setPersonId,
    search,
    setSearch,
    invoicePeriods,
  };
}
