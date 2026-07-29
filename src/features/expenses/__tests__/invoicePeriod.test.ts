import {
  getExpenseInvoiceKey,
  generateInvoicePeriods,
  getCurrentInvoiceKey,
  getCardInvoiceMonthLabel,
} from '../utils/invoicePeriod';
import type { Card, Expense } from '@/shared/types';

const azul: Card = {
  id: 'azul',
  name: 'Azul',
  brand: 'Visa',
  last4: '1675',
  color: '#2196F3',
  closingDay: 19,
  dueDay: 25,
  limit: 10000,
};

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e',
    date: '2026-06-01',
    title: 'x',
    categoryId: 'cat',
    amount: 0,
    cardId: null,
    createdAt: new Date(),
    ...partial,
  };
}

describe('getExpenseInvoiceKey', () => {
  it('despesa sem cartão usa o mês-calendário', () => {
    const now = new Date(2026, 6, 29); // 29/07/2026
    expect(getExpenseInvoiceKey(expense({ date: '2026-07-15', cardId: null }), [], now)).toBe('0');
    expect(getExpenseInvoiceKey(expense({ date: '2026-06-15', cardId: null }), [], now)).toBe('2026-06');
  });

  it('despesa em cartão cuja fatura já fechou não conta como "atual", e usa o mês em que a fatura fechou', () => {
    // Hoje = 29/07/2026. Cartão Azul fecha dia 19: a fatura de julho já
    // fechou (19/07), a fatura aberta agora é a que fecha em 19/08. Mesmo
    // com "hoje" já em julho, essa despesa deve bater com o chip "Jul/26".
    const now = new Date(2026, 6, 29);
    const spotify = expense({ date: '2026-07-08', cardId: 'azul' });
    expect(getExpenseInvoiceKey(spotify, [azul], now)).not.toBe(getCurrentInvoiceKey());
    expect(getExpenseInvoiceKey(spotify, [azul], now)).toBe('2026-07');
  });

  it('despesa em cartão ainda dentro da fatura aberta conta como "atual"', () => {
    // Compra em 25/07, depois do fechamento (19/07) → já é fatura de agosto,
    // que é a fatura aberta em 29/07.
    const now = new Date(2026, 6, 29);
    const compra = expense({ date: '2026-07-25', cardId: 'azul' });
    expect(getExpenseInvoiceKey(compra, [azul], now)).toBe(getCurrentInvoiceKey());
  });
});

describe('generateInvoicePeriods', () => {
  it('returns monthsBack+1 periods', () => {
    const periods = generateInvoicePeriods(6);
    expect(periods).toHaveLength(7);
  });

  it('first period is labeled "Atual" and keyed "0"', () => {
    const periods = generateInvoicePeriods(3);
    expect(periods[0].label).toBe('Atual');
    expect(periods[0].key).toBe('0');
  });

  it('each period has key, label, start, end', () => {
    const periods = generateInvoicePeriods(1);
    for (const p of periods) {
      expect(p.key).toMatch(/^(0|\d{4}-\d{2})$/);
      expect(p.label).toBeTruthy();
      expect(p.start).toBeInstanceOf(Date);
      expect(p.end).toBeInstanceOf(Date);
    }
  });

  it('segundo chip é o mês-calendário corrente (não pula pro mês anterior)', () => {
    // Hoje = 29/07/2026: "Atual" é a fatura aberta (card-aware), mas o
    // mês-calendário de julho ainda merece seu próprio chip "Jul/26", já
    // que faturas que fecharam este mês (ex: dia 19) caem nele.
    const now = new Date(2026, 6, 29);
    const periods = generateInvoicePeriods(3, now);
    expect(periods.map((p) => p.label)).toEqual(['Atual', 'Jul/26', 'Jun/26', 'Mai/26']);
    expect(periods.map((p) => p.key)).toEqual(['0', '2026-07', '2026-06', '2026-05']);
  });

  it('periods are in descending order (newest first)', () => {
    const periods = generateInvoicePeriods(3);
    for (let i = 0; i < periods.length - 1; i++) {
      expect(periods[i].start >= periods[i + 1].start).toBe(true);
    }
  });
});

describe('getCurrentInvoiceKey', () => {
  it('is always "0" (fatura ainda aberta)', () => {
    expect(getCurrentInvoiceKey()).toBe('0');
  });
});

describe('getCardInvoiceMonthLabel', () => {
  it('usa o mês da compra quando cai antes do fechamento', () => {
    const compra = expense({ date: '2026-07-08', cardId: 'azul' });
    expect(getCardInvoiceMonthLabel(compra, azul)).toBe('Jul');
  });

  it('avança pro mês seguinte quando a compra cai depois do fechamento', () => {
    const compra = expense({ date: '2026-07-25', cardId: 'azul' });
    expect(getCardInvoiceMonthLabel(compra, azul)).toBe('Ago');
  });
});
