import { calculateSplit, getTotalOwed, scaleSplit } from '../utils/splitCalc';
import type { Split } from '@/shared/types';

describe('calculateSplit — estorno (valor negativo)', () => {
  it('equal: quotas negativas, inclusive a sua', () => {
    const { perPerson, yourShare } = calculateSplit(-300, { type: 'equal', members: ['a', 'b'] });
    expect(perPerson.a).toBeCloseTo(-100);
    expect(perPerson.b).toBeCloseTo(-100);
    expect(yourShare).toBeCloseTo(-100);
  });

  it('full: o estorno volta todo para as pessoas, a sua parte fica 0', () => {
    const { perPerson, yourShare } = calculateSplit(-200, { type: 'full', members: ['a', 'b'] });
    expect(perPerson.a).toBeCloseTo(-100);
    expect(perPerson.b).toBeCloseTo(-100);
    expect(yourShare).toBe(0);
  });

  it('custom: espelha a compra (valores positivos viram negativos)', () => {
    const split: Split = { type: 'custom', members: ['a', 'b'], custom: { a: 80, b: 120 } };
    const { perPerson, yourShare } = calculateSplit(-300, split);
    expect(perPerson.a).toBe(-80);
    expect(perPerson.b).toBe(-120);
    expect(yourShare).toBeCloseTo(-100);
  });

  it('custom: aceita os valores já negativos, com o mesmo resultado', () => {
    const split: Split = { type: 'custom', members: ['a', 'b'], custom: { a: -80, b: -120 } };
    const { perPerson, yourShare } = calculateSplit(-300, split);
    expect(perPerson.a).toBe(-80);
    expect(perPerson.b).toBe(-120);
    expect(yourShare).toBeCloseTo(-100);
  });

  it('custom: quando as partes passam do estorno, a sua fica 0 (não vira positiva)', () => {
    const split: Split = { type: 'custom', members: ['a'], custom: { a: 400 } };
    const { perPerson, yourShare } = calculateSplit(-300, split);
    expect(perPerson.a).toBe(-400);
    expect(yourShare).toBe(0);
  });

  it('custom: membro sem valor fica 0 (sem -0)', () => {
    const split: Split = { type: 'custom', members: ['a', 'b'], custom: { a: 50 } };
    const { perPerson, yourShare } = calculateSplit(-100, split);
    expect(perPerson.a).toBe(-50);
    expect(Object.is(perPerson.b, 0)).toBe(true);
    expect(yourShare).toBe(-50);
  });

  it('compra + estorno somados zeram o que a pessoa deve', () => {
    const split: Split = { type: 'custom', members: ['ana'], custom: { ana: 70 } };
    const map = getTotalOwed([
      { amount: 100, split },
      { amount: -100, split },
    ]);
    expect(map.ana).toBeCloseTo(0);
  });
});

describe('scaleSplit', () => {
  it('equal e full voltam iguais (cópia)', () => {
    const equal: Split = { type: 'equal', members: ['a'] };
    const scaled = scaleSplit(equal, 100, -40);
    expect(scaled).toEqual(equal);
    expect(scaled).not.toBe(equal);
    expect(scaleSplit({ type: 'full', members: ['a', 'b'] }, 100, 10)).toEqual({ type: 'full', members: ['a', 'b'] });
  });

  it('custom: escala pela proporção do novo valor, em centavos', () => {
    const split: Split = { type: 'custom', members: ['a', 'b'], custom: { a: 30, b: 45 } };
    // Estorno parcial de 1/3 da compra de 150.
    expect(scaleSplit(split, 150, -50)).toEqual({ type: 'custom', members: ['a', 'b'], custom: { a: 10, b: 15 } });
    // Mesma parcela: proporção 1.
    expect(scaleSplit(split, 150, 150).custom).toEqual({ a: 30, b: 45 });
  });

  it('custom: arredonda e trata valor original 0', () => {
    const split: Split = { type: 'custom', members: ['a'], custom: { a: 10 } };
    expect(scaleSplit(split, 3, 1).custom).toEqual({ a: 3.33 });
    expect(scaleSplit(split, 0, 50).custom).toEqual({ a: 0 });
  });
});
