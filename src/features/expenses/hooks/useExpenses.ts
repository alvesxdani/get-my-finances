import { useCallback } from 'react';
import { orderBy, deleteField } from 'firebase/firestore';
import { useFirestoreCollection } from '@/shared/hooks/useFirestoreCollection';
import { addDocument, updateDocument, deleteDocument } from '@/shared/services/firestore';
import { DEFAULT_CATEGORIES } from '@/constants/categories';
import type { Expense } from '@/shared/types';

export function useExpenses(userId: string | null) {
  const { data: expenses, loading } = useFirestoreCollection<Expense>(
    userId,
    'expenses',
    [orderBy('date', 'desc')],
  );

  const addExpense = useCallback(
    async (data: Omit<Expense, 'id' | 'createdAt'>) => {
      if (!userId) return;
      await addDocument<Omit<Expense, 'id'>>(userId, 'expenses', data as Omit<Expense, 'id'>);
    },
    [userId],
  );

  const updateExpense = useCallback(
    async (id: string, data: Omit<Expense, 'id' | 'createdAt'>) => {
      if (!userId) return;
      // updateDoc faz merge: campos opcionais ausentes precisam ser apagados
      // explicitamente, senão valores antigos (parcelas/divisão) permaneceriam.
      const payload: Record<string, unknown> = { ...data };
      if (!data.installments) payload.installments = deleteField();
      if (!data.split) payload.split = deleteField();
      await updateDocument(userId, 'expenses', id, payload);
    },
    [userId],
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      if (!userId) return;
      await deleteDocument(userId, 'expenses', id);
    },
    [userId],
  );

  return { expenses, categories: DEFAULT_CATEGORIES, loading, addExpense, updateExpense, deleteExpense };
}
