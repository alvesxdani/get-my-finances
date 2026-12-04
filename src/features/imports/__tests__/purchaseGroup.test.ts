import {
  firstInstallmentInvoiceKey,
  isReconciliationCandidate,
  purchaseGroupId,
  type PurchaseGroupInput,
} from '../utils/purchaseGroup';
import type { Card, Expense } from '@/shared/types';

const azul: Card = {
  id: 'azul', name: 'Azul', brand: 'Visa', last4: '1675',
  color: '#1593D8', closingDay: 19, dueDay: 25, limit: 10000,
};

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e', date: '2026-06-22', title: 'x', categoryId: 'outros',
    amount: 0, cardId: 'azul', createdAt: new Date(), ...partial,
  };
}

describe('firstInstallmentInvoiceKey', () => {
  it('volta n − 1 competências, atravessando o ano', () => {
    expect(firstInstallmentInvoiceKey('2026-07', { count: 10, current: 1 })).toBe('2026-07');
    expect(firstInstallmentInvoiceKey('2026-07', { count: 10, current: 3 })).toBe('2026-05');
    expect(firstInstallmentInvoiceKey('2026-02', { count: 10, current: 4 })).toBe('2025-11');
  });
});

describe('purchaseGroupId', () => {
  const p1: PurchaseGroupInput = {
    cardId: 'azul', description: 'MAGALU PARC 01/10', amount: 150,
    installments: { count: 10, current: 1 }, invoiceKey: '2026-05',
  };

  it('é o mesmo para todas as parcelas da mesma compra', () => {
    const id = purchaseGroupId(p1);
    expect(id).toMatch(/^pg_[0-9a-f]{64}$/);
    expect(purchaseGroupId({ ...p1, description: 'Magalu Parc 02/10', installments: { count: 10, current: 2 }, invoiceKey: '2026-06' })).toBe(id);
    expect(purchaseGroupId({ ...p1, description: 'MAGALU 10/10', installments: { count: 10, current: 10 }, invoiceKey: '2027-02' })).toBe(id);
  });

  it('separa compras iguais feitas em meses diferentes', () => {
    const outra = { ...p1, installments: { count: 10, current: 1 }, invoiceKey: '2026-06' };
    expect(purchaseGroupId(outra)).not.toBe(purchaseGroupId(p1));
  });

  it('muda com cartão, nº de parcelas, valor da parcela ou data da 1ª parcela', () => {
    const id = purchaseGroupId(p1);
    expect(purchaseGroupId({ ...p1, cardId: 'roxo' })).not.toBe(id);
    expect(purchaseGroupId({ ...p1, installments: { count: 12, current: 1 } })).not.toBe(id);
    expect(purchaseGroupId({ ...p1, amount: 150.01 })).not.toBe(id);
    expect(purchaseGroupId({ ...p1, firstInstallmentDate: '2026-04-28' })).not.toBe(id);
  });

  it('não existe para compra à vista', () => {
    expect(purchaseGroupId({ ...p1, installments: undefined })).toBeUndefined();
    expect(purchaseGroupId({ ...p1, installments: { count: 1, current: 1 } })).toBeUndefined();
  });
});

describe('isReconciliationCandidate', () => {
  // Manual: 25/05 (> dia 19) → 1ª parcela em 2026-06; 10 × 150.
  const manual = expense({ id: 'm', date: '2026-05-25', amount: 1500, installments: { count: 10, current: 1 } });
  const importada = (partial: Partial<Expense>) =>
    expense({ id: 'i', amount: 150, invoiceKey: '2026-08', installments: { count: 10, current: 3 }, ...partial });

  it('sugere vínculo quando cartão, parcelas, valor e competência batem', () => {
    expect(isReconciliationCandidate(manual, importada({}), [azul])).toBe(true);
  });

  it('tolera R$ 0,02 de arredondamento e 1 mês de diferença no fechamento', () => {
    expect(isReconciliationCandidate(manual, importada({ amount: 150.02 }), [azul])).toBe(true);
    expect(isReconciliationCandidate(manual, importada({ amount: 150.03 }), [azul])).toBe(false);
    expect(isReconciliationCandidate(manual, importada({ invoiceKey: '2026-09' }), [azul])).toBe(true);
    expect(isReconciliationCandidate(manual, importada({ invoiceKey: '2026-10' }), [azul])).toBe(false);
  });

  it('recusa cartão, nº de parcelas ou tipo de linha diferentes', () => {
    expect(isReconciliationCandidate(manual, importada({ cardId: 'roxo' }), [azul])).toBe(false);
    expect(isReconciliationCandidate(manual, importada({ installments: { count: 12, current: 3 } }), [azul])).toBe(false);
    expect(isReconciliationCandidate(manual, importada({ invoiceKey: undefined }), [azul])).toBe(false);
    expect(isReconciliationCandidate(importada({}), importada({}), [azul])).toBe(false);
    expect(isReconciliationCandidate({ ...manual, installments: undefined }, importada({}), [azul])).toBe(false);
    expect(isReconciliationCandidate(manual, importada({}), [])).toBe(false);
  });
});
