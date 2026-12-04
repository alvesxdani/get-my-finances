/// <reference types="node" />
import { readFileSync } from 'fs';
import { resolve } from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, deleteField, doc, getDoc, setDoc, setLogLevel, updateDoc } from 'firebase/firestore';

/**
 * Regras do Firestore (firestore.rules) contra o emulador.
 * Rode com `npm run test:rules` (ver firestore-tests/README.md).
 */

const PROJECT_ID = 'demo-get-my-finances';
const ALICE = 'alice';
const BOB = 'bob';

let env: RulesTestEnvironment;

const expense = (extra: Record<string, unknown> = {}) => ({
  date: '2026-06-22',
  title: 'Café',
  categoryId: 'alimentacao',
  amount: 12.3,
  cardId: 'azul',
  ...extra,
});

const ofImportRef = {
  source: 'openfinance',
  externalId: 'tx1',
  fingerprint: 'f'.repeat(64),
  rawDescription: 'CAFE',
};
const csvImportRef = { source: 'csv', fingerprint: 'a'.repeat(64), rawDescription: 'CAFE' };
const external = { provider: 'pluggy', accountId: 'acc1', itemId: 'item1' };

const aliceDb = () => env.authenticatedContext(ALICE).firestore();
const bobDb = () => env.authenticatedContext(BOB).firestore();
const anonDb = () => env.unauthenticatedContext().firestore();

/** Grava ignorando as regras (como o servidor com Admin SDK). */
async function seed(path: string, data: Record<string, unknown>) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), path), data);
  });
}

beforeAll(async () => {
  // As negações esperadas viram avisos de gRPC no console; só erros interessam.
  setLogLevel('error');
  env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8') },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
});

describe('isolamento por usuário', () => {
  it.each(['expenses', 'cards', 'people', 'invoices', 'importBatches'])(
    'o dono lê e escreve em users/{uid}/%s',
    async (col) => {
      const ref = doc(aliceDb(), `users/${ALICE}/${col}/d1`);
      await assertSucceeds(setDoc(ref, { name: 'x' }));
      await assertSucceeds(getDoc(ref));
      await assertSucceeds(updateDoc(ref, { name: 'y' }));
      await assertSucceeds(deleteDoc(ref));
    },
  );

  it.each(['expenses', 'cards', 'people', 'invoices', 'connections'])(
    'outro usuário não lê nem escreve em users/{uid}/%s',
    async (col) => {
      await seed(`users/${ALICE}/${col}/d1`, { name: 'x' });
      const ref = doc(bobDb(), `users/${ALICE}/${col}/d1`);
      await assertFails(getDoc(ref));
      await assertFails(setDoc(ref, { name: 'y' }));
      await assertFails(deleteDoc(ref));
    },
  );

  it('sem login, nada', async () => {
    await seed(`users/${ALICE}/expenses/d1`, expense());
    await assertFails(getDoc(doc(anonDb(), `users/${ALICE}/expenses/d1`)));
    await assertFails(setDoc(doc(anonDb(), `users/${ALICE}/expenses/d2`), expense()));
  });

  it('o documento raiz do usuário segue do dono', async () => {
    await assertSucceeds(setDoc(doc(aliceDb(), `users/${ALICE}`), { a: 1 }));
    await assertFails(getDoc(doc(bobDb(), `users/${ALICE}`)));
  });

  it('caminhos fora de users/ são negados', async () => {
    await assertFails(setDoc(doc(aliceDb(), 'public/x'), { a: 1 }));
    await assertFails(getDoc(doc(aliceDb(), 'public/x')));
  });
});

describe('despesas: importRef', () => {
  it('lançamento manual (sem importRef) funciona como antes', async () => {
    const ref = doc(aliceDb(), `users/${ALICE}/expenses/m1`);
    await assertSucceeds(setDoc(ref, expense({ split: { type: 'equal', members: ['p1'] } })));
    await assertSucceeds(updateDoc(ref, { amount: 20, split: deleteField(), installments: deleteField() }));
  });

  it('o cliente grava importRef de arquivo (OFX/CSV/PDF)', async () => {
    const ref = doc(aliceDb(), `users/${ALICE}/expenses/fp_1`);
    await assertSucceeds(setDoc(ref, expense({ invoiceKey: '2026-07', importRef: csvImportRef, review: 'new' })));
    await assertSucceeds(setDoc(ref, { importRef: { ...csvImportRef, batchId: 'b2' } }, { merge: true }));
  });

  it('o cliente não cria linha com importRef do Open Finance', async () => {
    await assertFails(setDoc(doc(aliceDb(), `users/${ALICE}/expenses/of_tx1`), expense({ importRef: ofImportRef })));
  });

  it('o cliente atribui uma linha do Open Finance sem tocar no importRef', async () => {
    await seed(`users/${ALICE}/expenses/of_tx1`, expense({ importRef: ofImportRef, review: 'new' }));
    const ref = doc(aliceDb(), `users/${ALICE}/expenses/of_tx1`);
    await assertSucceeds(updateDoc(ref, { split: { type: 'full', members: ['p1'] }, review: 'done', categoryId: 'lazer' }));
    await assertSucceeds(deleteDoc(ref));
  });

  it('o cliente não altera, não remove e não troca o importRef do Open Finance', async () => {
    await seed(`users/${ALICE}/expenses/of_tx1`, expense({ importRef: ofImportRef }));
    const ref = doc(aliceDb(), `users/${ALICE}/expenses/of_tx1`);
    await assertFails(updateDoc(ref, { 'importRef.externalId': 'tx2' }));
    await assertFails(updateDoc(ref, { importRef: deleteField() }));
    await assertFails(updateDoc(ref, { importRef: csvImportRef }));
  });

  it('o cliente não promove uma linha de arquivo a Open Finance', async () => {
    await seed(`users/${ALICE}/expenses/fp_1`, expense({ importRef: csvImportRef }));
    await assertFails(updateDoc(doc(aliceDb(), `users/${ALICE}/expenses/fp_1`), { importRef: ofImportRef }));
  });
});

describe('cartões: external', () => {
  it('o cliente cria e edita cartão sem external', async () => {
    const ref = doc(aliceDb(), `users/${ALICE}/cards/c1`);
    await assertSucceeds(setDoc(ref, { name: 'Azul', closingDay: 19 }));
    await assertSucceeds(updateDoc(ref, { closingDay: 20 }));
  });

  it('o cliente não grava external', async () => {
    await assertFails(setDoc(doc(aliceDb(), `users/${ALICE}/cards/c2`), { name: 'Azul', external }));
    await seed(`users/${ALICE}/cards/c3`, { name: 'Azul' });
    await assertFails(updateDoc(doc(aliceDb(), `users/${ALICE}/cards/c3`), { external }));
  });

  it('cartão vinculado pelo servidor: o cliente edita o resto, mas não o external', async () => {
    await seed(`users/${ALICE}/cards/c4`, { name: 'Azul', external });
    const ref = doc(aliceDb(), `users/${ALICE}/cards/c4`);
    await assertSucceeds(updateDoc(ref, { color: '#000000' }));
    await assertFails(updateDoc(ref, { external: deleteField() }));
    await assertFails(updateDoc(ref, { 'external.accountId': 'acc2' }));
  });
});

describe('connections (só servidor)', () => {
  it('o dono lê, mas não escreve', async () => {
    await seed(`users/${ALICE}/connections/pluggy`, { status: 'ok' });
    const ref = doc(aliceDb(), `users/${ALICE}/connections/pluggy`);
    await assertSucceeds(getDoc(ref));
    await assertFails(setDoc(ref, { status: 'x' }));
    await assertFails(updateDoc(ref, { status: 'x' }));
    await assertFails(deleteDoc(ref));
    await assertFails(setDoc(doc(aliceDb(), `users/${ALICE}/connections/nova`), { status: 'x' }));
  });
});
