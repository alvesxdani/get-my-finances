import { useEffect, useState } from 'react';
import { QueryConstraint } from 'firebase/firestore';
import { subscribeToCollection } from '@/shared/services/firestore';

export function useFirestoreCollection<T extends { id: string }>(
  userId: string | null,
  col: string,
  constraints: QueryConstraint[] = [],
): { data: T[]; loading: boolean } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setData([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeToCollection<T>(userId, col, (items) => {
      setData(items);
      setLoading(false);
    }, constraints);
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, col]);

  return { data, loading };
}
