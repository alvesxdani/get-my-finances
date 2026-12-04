import type { Persistence } from 'firebase/auth';

/**
 * `getReactNativePersistence` existe no build React Native do `firebase/auth`
 * (resolvido pelo Metro), mas os tipos públicos do pacote apontam para o build
 * web, que não o exporta. Esta declaração só expõe o tipo.
 */
declare module 'firebase/auth' {
  interface ReactNativeAsyncStorage {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}
