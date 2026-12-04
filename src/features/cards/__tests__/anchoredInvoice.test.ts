import {
  getCardInvoiceItems,
  getCardInvoiceTotal,
  indexToInvoiceKey,
  invoiceKeyToIndex,
  isInvoiceKey,
} from '../utils/cardInvoice';
import { getExpenseInvoiceSlice } from '@/features/expenses/utils/invoicePeriod';
import { computeInvoiceSummary } from '@/features/dashboard/utils/summary';
import type { Card, Expense } from '@/shared/types';

/**
 * Linhas "ancoradas" numa fatura (`invoiceKey`), como as que virão da
 * importação de arquivo ou do Open Finance, e regressão dos lançamentos
 * manuais.
 */

const azul: Card = {
  id: 'azul', name: 'Azul', brand: 'Visa', last4: '1675',
  color: '#1593D8', closingDay: 19, dueDay: 25, limit: 10000,
};
const roxo: Card = {
  id: 'roxo', name: 'Roxo', brand: 'Mastercard', last4: '0001',
  color: '#7E57C2', closingDay: 5, dueDay: 12, limit: 5000,
};

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e', date: '2026-06-22', title: 'x', categoryId: 'outros',
    amount: 0, cardId: 'azul', createdAt: new Date(), ...partial,
  };
}

// Hoje = 27/06/2026 → fatura aberta do Azul: 20/06 → 19/07, competência 2026-07.
const now = new Date(2026, 5, 27);

describe('chaves de competência', () => {
  it('valida e converte "YYYY-MM" ida e volta', () => {
    expect(isInvoiceKey('2026-07')).toBe(true);
    expect(isInvoiceKey('2026-13')).toBe(false);
    expect(isInvoiceKey('2026-7')).toBe(false);
    expect(isInvoiceKey('0')).toBe(false);
    expect(isInvoiceKey(undefined)).toBe(false);
    expect(indexToInvoiceKey(invoiceKeyToIndex('2026-01') - 1)).toBe('2025-12');
    expect(indexToInvoiceKey(invoiceKeyToIndex('2026-12') + 1)).toBe('2027-01');
  });
});

describe('getCardInvoiceItems — linha ancorada', () => {
  it('entra só na competência indicada, com o valor cheio, mesmo com parcelas', () => {
    const parcela = expense({
      id: 'p3', date: '2026-04-10', amount: 100, invoiceKey: '2026-07',
      installments: { count: 10, current: 3 }, importRef: {
        source: 'csv', fingerprint: 'x', rawDescription: 'LOJA PARC 03/10',
      },
    });
    const items = getCardInvoiceItems(azul, [parcela], now);
    expect(items).toEqual([{ expense: parcela, amount: 100 }]);

    // Nas faturas vizinhas a linha não aparece: não projeta parcelas.
    expect(getCardInvoiceItems(azul, [parcela], new Date(2026, 4, 27))).toEqual([]); // 2026-06
    expect(getCardInvoiceItems(azul, [parcela], new Date(2026, 6, 27))).toEqual([]); // 2026-08
  });

  it('a competência manda, não a data da compra nem o closingDay', () => {
    // Pela data (22/06 > 19) cairia em 2026-07; o banco diz 2026-06.
    const linha = expense({ id: 'l', date: '2026-06-22', amount: 50, invoiceKey: '2026-06' });
    expect(getCardInvoiceItems(azul, [linha], now)).toEqual([]);
    expect(getCardInvoiceItems(azul, [linha], new Date(2026, 5, 10))).toHaveLength(1);
  });

  it('estorno (valor negativo) reduz o total da fatura', () => {
    const compra = expense({ id: 'c', amount: 300, invoiceKey: '2026-07' });
    const estorno = expense({ id: 'r', amount: -120, kind: 'refund', invoiceKey: '2026-07' });
    expect(getCardInvoiceTotal(azul, [compra, estorno], now)).toBeCloseTo(180);
  });

  it('respeita o cartão', () => {
    const linha = expense({ id: 'l', amount: 50, invoiceKey: '2026-07', cardId: 'roxo' });
    expect(getCardInvoiceItems(azul, [linha], now)).toEqual([]);
  });

  it('invoiceKey inválido é ignorado e a linha volta ao cálculo manual', () => {
    const linha = expense({ id: 'l', date: '2026-06-22', amount: 50, invoiceKey: 'lixo' });
    expect(getCardInvoiceItems(azul, [linha], now)).toEqual([{ expense: linha, amount: 50 }]);
  });
});

describe('getExpenseInvoiceSlice — linha ancorada', () => {
  const parcela = expense({
    id: 'p3', date: '2026-04-10', amount: 100, invoiceKey: '2026-07',
    installments: { count: 10, current: 3 },
  });

  it('existe só na competência indicada, com o valor cheio e a parcela para exibir', () => {
    expect(getExpenseInvoiceSlice(parcela, [azul], '2026-07', now)).toEqual({ amount: 100, installmentAt: 3 });
    expect(getExpenseInvoiceSlice(parcela, [azul], '2026-06', now)).toBeUndefined();
    expect(getExpenseInvoiceSlice(parcela, [azul], '2026-08', now)).toBeUndefined();
  });

  it('"0" (fatura aberta) usa a fatura atual do cartão', () => {
    expect(getExpenseInvoiceSlice(parcela, [azul], '0', now)).toEqual({ amount: 100, installmentAt: 3 });
    expect(getExpenseInvoiceSlice(parcela, [azul], '0', new Date(2026, 6, 27))).toBeUndefined();
  });

  it('à vista não informa parcela', () => {
    const linha = expense({ id: 'l', amount: 40, invoiceKey: '2026-07' });
    expect(getExpenseInvoiceSlice(linha, [azul], '2026-07', now)).toEqual({ amount: 40 });
  });
});

describe('computeInvoiceSummary — linha ancorada', () => {
  it('a divisão usa o valor cheio da linha (fator 1)', () => {
    const parcela = expense({
      id: 'p', amount: 100, invoiceKey: '2026-07',
      installments: { count: 10, current: 3 },
      split: { type: 'equal', members: ['ana'] },
    });
    const { invoiceTotal, owedMap, yourPart } = computeInvoiceSummary([azul], [parcela], now);
    expect(invoiceTotal).toBeCloseTo(100);
    expect(owedMap.ana).toBeCloseTo(50);
    expect(yourPart).toBeCloseTo(50);
  });

  it('estorno dividido reduz o que a pessoa deve', () => {
    const compra = expense({
      id: 'c', amount: 200, invoiceKey: '2026-07',
      split: { type: 'full', members: ['ana'] },
    });
    const estorno = expense({
      id: 'r', amount: -80, kind: 'refund', invoiceKey: '2026-07',
      split: { type: 'full', members: ['ana'] },
    });
    const { invoiceTotal, owedMap, yourPart } = computeInvoiceSummary([azul], [compra, estorno], now);
    expect(invoiceTotal).toBeCloseTo(120);
    expect(owedMap.ana).toBeCloseTo(120);
    expect(yourPart).toBeCloseTo(0);
  });
});

describe('regressão — lançamentos manuais', () => {
  // Valores calculados antes da Fase 0 (commit 7cf9942), fixados aqui.
  const manuais: Expense[] = [
    expense({ id: 'avista', date: '2026-06-22', amount: 100, split: { type: 'equal', members: ['ana'] } }),
    expense({
      id: 'parcelado', date: '2026-05-25', amount: 1200,
      installments: { count: 12, current: 1 },
      split: { type: 'custom', members: ['ana', 'bia'], custom: { ana: 300, bia: 600 } },
    }),
    expense({ id: 'antigo', date: '2026-05-10', amount: 500 }),
    expense({
      id: 'migrado', date: '2026-06-01', amount: 600,
      installments: { count: 6, current: 3 },
      split: { type: 'full', members: ['bia'] },
    }),
    expense({ id: 'roxo', date: '2026-06-03', amount: 80, cardId: 'roxo' }),
    expense({ id: 'semcartao', date: '2026-06-22', amount: 30, cardId: null }),
  ];
  const ancoradas: Expense[] = [
    expense({ id: 'imp1', amount: 999, invoiceKey: '2026-03', split: { type: 'equal', members: ['ana'] } }),
    expense({ id: 'imp2', amount: 777, invoiceKey: '2026-07', cardId: 'roxo' }),
  ];

  it('resumo da fatura aberta igual ao de antes', () => {
    const s = computeInvoiceSummary([azul, roxo], manuais, now);
    // Azul (2026-07): avista 100 + parcelado 100 + migrado 100. Roxo (2026-07): 0 (roxo caiu em 2026-06).
    expect(s.invoiceTotal).toBeCloseTo(300);
    expect(s.owedMap.ana).toBeCloseTo(50 + 25);
    expect(s.owedMap.bia).toBeCloseTo(50 + 100);
    expect(s.yourPart).toBeCloseTo(300 - 225);
  });

  it('slices por competência iguais aos de antes', () => {
    const slice = (id: string, key: string) =>
      getExpenseInvoiceSlice(manuais.find((e) => e.id === id)!, [azul, roxo], key, now);
    expect(slice('avista', '2026-07')).toEqual({ amount: 100 });
    expect(slice('avista', '2026-06')).toBeUndefined();
    expect(slice('parcelado', '2026-06')).toEqual({ amount: 100, installmentAt: 1 });
    expect(slice('parcelado', '2027-05')).toEqual({ amount: 100, installmentAt: 12 });
    expect(slice('parcelado', '2027-06')).toBeUndefined();
    expect(slice('migrado', '2026-04')).toEqual({ amount: 100, installmentAt: 1 });
    expect(slice('migrado', '2026-09')).toEqual({ amount: 100, installmentAt: 6 });
    expect(slice('migrado', '2026-10')).toBeUndefined();
    expect(slice('roxo', '2026-06')).toEqual({ amount: 80 });
    expect(slice('semcartao', '2026-06')).toEqual({ amount: 30 });
    expect(slice('semcartao', '0')).toEqual({ amount: 30 });
  });

  it('linhas ancoradas de outras competências/cartões não mexem nos manuais', () => {
    const antes = computeInvoiceSummary([azul, roxo], manuais, now);
    const depois = computeInvoiceSummary([azul, roxo], [...manuais, ...ancoradas], now);
    // imp2 cai no Roxo 2026-07 = fatura aberta do Roxo (27/06 > dia 5) → soma só ela.
    expect(depois.invoiceTotal).toBeCloseTo(antes.invoiceTotal + 777);
    expect(depois.owedMap).toEqual(antes.owedMap);
    const azulItems = getCardInvoiceItems(azul, [...manuais, ...ancoradas], now);
    expect(azulItems.map((i) => [i.expense.id, i.amount])).toEqual(
      getCardInvoiceItems(azul, manuais, now).map((i) => [i.expense.id, i.amount]),
    );
  });
});
