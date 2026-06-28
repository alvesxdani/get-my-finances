import { calculateSplit, getTotalOwed } from '../utils/splitCalc';
import type { Split } from '@/shared/types';

describe('calculateSplit — equal', () => {
  it('splits evenly among members + you', () => {
    const split: Split = { type: 'equal', members: ['a', 'b'] };
    const { perPerson, yourShare } = calculateSplit(300, split);
    expect(perPerson['a']).toBeCloseTo(100);
    expect(perPerson['b']).toBeCloseTo(100);
    expect(yourShare).toBeCloseTo(100);
  });

  it('handles single member', () => {
    const split: Split = { type: 'equal', members: ['x'] };
    const { perPerson, yourShare } = calculateSplit(200, split);
    expect(perPerson['x']).toBeCloseTo(100);
    expect(yourShare).toBeCloseTo(100);
  });
});

describe('calculateSplit — full', () => {
  it('divides the whole total among members, you pay nothing', () => {
    const split: Split = { type: 'full', members: ['a', 'b'] };
    const { perPerson, yourShare } = calculateSplit(300, split);
    expect(perPerson['a']).toBeCloseTo(150);
    expect(perPerson['b']).toBeCloseTo(150);
    expect(yourShare).toBe(0);
  });

  it('assigns the full total to a single member', () => {
    const split: Split = { type: 'full', members: ['x'] };
    const { perPerson, yourShare } = calculateSplit(200, split);
    expect(perPerson['x']).toBeCloseTo(200);
    expect(yourShare).toBe(0);
  });
});

describe('calculateSplit — custom', () => {
  it('uses custom amounts and calculates your remainder', () => {
    const split: Split = {
      type: 'custom',
      members: ['a', 'b'],
      custom: { a: 80, b: 120 },
    };
    const { perPerson, yourShare } = calculateSplit(300, split);
    expect(perPerson['a']).toBe(80);
    expect(perPerson['b']).toBe(120);
    expect(yourShare).toBeCloseTo(100);
  });

  it('clamps yourShare to 0 when custom amounts exceed total', () => {
    const split: Split = {
      type: 'custom',
      members: ['a'],
      custom: { a: 400 },
    };
    const { yourShare } = calculateSplit(300, split);
    expect(yourShare).toBe(0);
  });
});

describe('getTotalOwed', () => {
  it('aggregates owed amounts across expenses', () => {
    const expenses = [
      { amount: 300, split: { type: 'equal' as const, members: ['ana'] } },
      { amount: 200, split: { type: 'equal' as const, members: ['ana', 'bruno'] } },
    ];
    const map = getTotalOwed(expenses);
    // First: ana owes 150; Second: ana+bruno each owe 200/3 ≈ 66.67
    expect(map['ana']).toBeCloseTo(150 + 200 / 3);
    expect(map['bruno']).toBeCloseTo(200 / 3);
  });

  it('ignores expenses without split', () => {
    const expenses = [{ amount: 100 }];
    const map = getTotalOwed(expenses);
    expect(Object.keys(map)).toHaveLength(0);
  });
});
