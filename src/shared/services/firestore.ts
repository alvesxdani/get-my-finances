import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from './firebase';

function userCol(userId: string, col: string) {
  return collection(db, 'users', userId, col);
}

export async function addDocument<T extends object>(
  userId: string,
  col: string,
  data: T,
): Promise<string> {
  const ref = await addDoc(userCol(userId, col), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateDocument<T extends object>(
  userId: string,
  col: string,
  id: string,
  data: Partial<T>,
): Promise<void> {
  await updateDoc(doc(db, 'users', userId, col, id), data as object);
}

export async function deleteDocument(
  userId: string,
  col: string,
  id: string,
): Promise<void> {
  await deleteDoc(doc(db, 'users', userId, col, id));
}

export function subscribeToCollection<T extends { id: string }>(
  userId: string,
  col: string,
  callback: (items: T[]) => void,
  constraints: QueryConstraint[] = [],
): () => void {
  const q = query(userCol(userId, col), ...constraints);
  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
    callback(items);
  });
}
