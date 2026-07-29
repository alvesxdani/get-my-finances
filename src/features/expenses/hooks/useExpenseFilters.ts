import { useMemo } from 'react';
import type { Card, Expense } from '@/shared/types';
import { getExpenseInvoiceKey, generateInvoicePeriods } from '../utils/invoicePeriod';
import { useAppData } from '@/shared/context/AppDataContext';

export function filterExpenses(
  expenses: Expense[],
  cards: Card[],
  invoiceKey: string,
  personId: string | null,
  search: string,
  now: Date = new Date(),
): Expense[] {
  return expenses.filter((e) => {
    if (getExpenseInvoiceKey(e, cards, now) !== invoiceKey) return false;
    if (personId && !e.split?.members.includes(personId)) return false;
    if (search && !e.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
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

  const total = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);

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
