import { useCallback } from 'react';
import { useFirestoreCollection } from '@/shared/hooks/useFirestoreCollection';
import { addDocument, updateDocument, deleteDocument } from '@/shared/services/firestore';
import type { Card } from '@/shared/types';

export function useCards(userId: string | null) {
  const { data: cards, loading } = useFirestoreCollection<Card>(userId, 'cards');

  const addCard = useCallback(
    async (data: Omit<Card, 'id'>) => {
      if (!userId) return;
      await addDocument<Omit<Card, 'id'>>(userId, 'cards', data);
    },
    [userId],
  );

  const updateCard = useCallback(
    async (id: string, data: Partial<Card>) => {
      if (!userId) return;
      await updateDocument<Card>(userId, 'cards', id, data);
    },
    [userId],
  );

  const deleteCard = useCallback(
    async (id: string) => {
      if (!userId) return;
      await deleteDocument(userId, 'cards', id);
    },
    [userId],
  );

  return { cards, loading, addCard, updateCard, deleteCard };
}
