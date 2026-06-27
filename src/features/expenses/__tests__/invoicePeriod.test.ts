import {
  formatInvoiceKey,
  getExpenseInvoiceKey,
  generateInvoicePeriods,
  getCurrentInvoiceKey,
} from '../utils/invoicePeriod';

describe('formatInvoiceKey', () => {
  it('formats a date to YYYY-MM', () => {
    expect(formatInvoiceKey(new Date(2026, 5, 15))).toBe('2026-06');
    expect(formatInvoiceKey(new Date(2026, 0, 1))).toBe('2026-01');
    expect(formatInvoiceKey(new Date(2025, 11, 31))).toBe('2025-12');
  });
});

describe('getExpenseInvoiceKey', () => {
  it('extracts YYYY-MM from a date string', () => {
    expect(getExpenseInvoiceKey('2026-06-18')).toBe('2026-06');
    expect(getExpenseInvoiceKey('2025-01-01')).toBe('2025-01');
  });
});

describe('generateInvoicePeriods', () => {
  it('returns monthsBack+1 periods', () => {
    const periods = generateInvoicePeriods(6);
    expect(periods).toHaveLength(7);
  });

  it('first period is labeled "Atual"', () => {
    const periods = generateInvoicePeriods(3);
    expect(periods[0].label).toBe('Atual');
  });

  it('each period has key, label, start, end', () => {
    const periods = generateInvoicePeriods(1);
    for (const p of periods) {
      expect(p.key).toMatch(/^\d{4}-\d{2}$/);
      expect(p.label).toBeTruthy();
      expect(p.start).toBeInstanceOf(Date);
      expect(p.end).toBeInstanceOf(Date);
    }
  });

  it('periods are in descending order (newest first)', () => {
    const periods = generateInvoicePeriods(3);
    for (let i = 0; i < periods.length - 1; i++) {
      expect(periods[i].start >= periods[i + 1].start).toBe(true);
    }
  });
});

describe('getCurrentInvoiceKey', () => {
  it('matches current year-month', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    expect(getCurrentInvoiceKey()).toBe(expected);
  });
});
