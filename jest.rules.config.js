// Testes das regras do Firestore. Precisam do emulador rodando, por isso
// ficam fora do `npx jest` padrão. Rode com `npm run test:rules`.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/firestore-tests'],
  testTimeout: 20000,
};
