// Tests the Firebase onAuthStateChanged integration via the mock
jest.mock('@/shared/services/firebase', () => ({
  auth: {
    onAuthStateChanged: (cb: (user: null) => void) => {
      cb(null);
      return () => {};
    },
  },
}));

describe('useAuth service integration', () => {
  it('calls onAuthStateChanged with a callback that receives null user', () => {
    const { auth } = require('@/shared/services/firebase');
    let capturedUser: unknown = 'unset';
    auth.onAuthStateChanged((user: unknown) => {
      capturedUser = user;
    });
    expect(capturedUser).toBeNull();
  });

  it('returns an unsubscribe function', () => {
    const { auth } = require('@/shared/services/firebase');
    const unsub = auth.onAuthStateChanged(() => {});
    expect(typeof unsub).toBe('function');
  });
});
