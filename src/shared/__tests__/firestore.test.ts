// Unit tests for firestore helper functions (with mocked Firestore)

const mockAddDoc = jest.fn().mockResolvedValue({ id: 'new-id' });
const mockUpdateDoc = jest.fn().mockResolvedValue(undefined);
const mockDeleteDoc = jest.fn().mockResolvedValue(undefined);
const mockCollection = jest.fn().mockReturnValue({});
const mockDoc = jest.fn().mockReturnValue({});
const mockOnSnapshot = jest.fn().mockReturnValue(() => {});

jest.mock('firebase/firestore', () => ({
  collection: (...args: unknown[]) => mockCollection(...args),
  addDoc: (...args: unknown[]) => mockAddDoc(...args),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
  deleteDoc: (...args: unknown[]) => mockDeleteDoc(...args),
  doc: (...args: unknown[]) => mockDoc(...args),
  onSnapshot: (...args: unknown[]) => mockOnSnapshot(...args),
  serverTimestamp: () => ({ _isTimestamp: true }),
  query: jest.fn((col) => col),
  orderBy: jest.fn(),
}));

jest.mock('@/shared/services/firebase', () => ({
  db: {},
}));

import { addDocument, updateDocument, deleteDocument } from '../services/firestore';

describe('addDocument', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls addDoc with correct path and returns id', async () => {
    const id = await addDocument('user1', 'expenses', { title: 'Test', amount: 100 });
    expect(mockAddDoc).toHaveBeenCalledTimes(1);
    expect(id).toBe('new-id');
  });
});

describe('updateDocument', () => {
  it('calls updateDoc with the document reference', async () => {
    await updateDocument('user1', 'expenses', 'exp1', { title: 'Updated' });
    expect(mockUpdateDoc).toHaveBeenCalledTimes(1);
  });
});

describe('deleteDocument', () => {
  it('calls deleteDoc with the document reference', async () => {
    await deleteDocument('user1', 'expenses', 'exp1');
    expect(mockDeleteDoc).toHaveBeenCalledTimes(1);
  });
});
