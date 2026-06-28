import { createContext, useContext } from 'react';
import type { Card, Category, Expense, Person } from '@/shared/types';

interface AppDataContextValue {
  userId: string | null;
  expenses: Expense[];
  categories: Category[];
  cards: Card[];
  people: Person[];
  expensesLoading: boolean;
  cardsLoading: boolean;
  peopleLoading: boolean;
  filterInvoiceKey: string;
  setFilterInvoiceKey: (key: string) => void;
  filterPersonId: string | null;
  setFilterPersonId: (id: string | null) => void;
  filterSearch: string;
  setFilterSearch: (v: string) => void;
  addExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  updateExpense: (id: string, data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addCard: (data: Omit<Card, 'id'>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  addPerson: (name: string, phone: string) => Promise<void>;
  updatePerson: (id: string, name: string, phone: string) => Promise<void>;
  deletePerson: (id: string) => Promise<void>;
}

export const AppDataContext = createContext<AppDataContextValue>({
  userId: null,
  expenses: [],
  categories: [],
  cards: [],
  people: [],
  expensesLoading: true,
  cardsLoading: true,
  peopleLoading: true,
  filterInvoiceKey: '',
  setFilterInvoiceKey: () => {},
  filterPersonId: null,
  setFilterPersonId: () => {},
  filterSearch: '',
  setFilterSearch: () => {},
  addExpense: async () => {},
  updateExpense: async () => {},
  deleteExpense: async () => {},
  addCard: async () => {},
  deleteCard: async () => {},
  addPerson: async () => {},
  updatePerson: async () => {},
  deletePerson: async () => {},
});

export function useAppData() {
  return useContext(AppDataContext);
}
