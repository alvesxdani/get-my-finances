import { useCallback } from 'react';
import { useFirestoreCollection } from '@/shared/hooks/useFirestoreCollection';
import { addDocument, updateDocument, deleteDocument } from '@/shared/services/firestore';
import { PEOPLE_COLORS } from '@/constants/categories';
import type { Person } from '@/shared/types';

export function usePeople(userId: string | null) {
  const { data: people, loading } = useFirestoreCollection<Person>(userId, 'people');

  const addPerson = useCallback(
    async (name: string, phone: string) => {
      if (!userId) return;
      const color = PEOPLE_COLORS[people.length % PEOPLE_COLORS.length];
      await addDocument<Omit<Person, 'id'>>(userId, 'people', { name, phone, color });
    },
    [userId, people.length],
  );

  const updatePerson = useCallback(
    async (id: string, name: string, phone: string) => {
      if (!userId) return;
      await updateDocument<Person>(userId, 'people', id, { name, phone });
    },
    [userId],
  );

  const deletePerson = useCallback(
    async (id: string) => {
      if (!userId) return;
      await deleteDocument(userId, 'people', id);
    },
    [userId],
  );

  return { people, loading, addPerson, updatePerson, deletePerson };
}
