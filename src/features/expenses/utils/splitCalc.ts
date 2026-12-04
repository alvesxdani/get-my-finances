import type { Split } from '@/shared/types';

export interface SplitResult {
  perPerson: Record<string, number>;
  yourShare: number;
}

/**
 * Divide `total` entre as pessoas de `split`.
 *
 * Estorno (`total < 0`): a divisão espelha a de uma compra. `equal` e `full`
 * já funcionam com quotas negativas (reduzem o que a pessoa deve). Em
 * `custom`, os valores são lidos em módulo e o resultado sai negativo, para
 * que o estorno nunca aumente o que alguém deve; a sua parte continua presa
 * entre o estorno e 0.
 */
export function calculateSplit(total: number, split: Split): SplitResult {
  if (split.type === 'equal') {
    const share = total / (split.members.length + 1);
    const perPerson: Record<string, number> = {};
    for (const m of split.members) {
      perPerson[m] = share;
    }
    return { perPerson, yourShare: share };
  }

  if (split.type === 'full') {
    // O valor total fica com as pessoas selecionadas; você não paga nada.
    const share = split.members.length > 0 ? total / split.members.length : 0;
    const perPerson: Record<string, number> = {};
    for (const m of split.members) {
      perPerson[m] = share;
    }
    return { perPerson, yourShare: 0 };
  }

  // custom
  if (total < 0) {
    const mirrored = calculateSplit(-total, {
      ...split,
      custom: split.custom
        ? Object.fromEntries(Object.entries(split.custom).map(([k, v]) => [k, Math.abs(v)]))
        : undefined,
    });
    const perPerson: Record<string, number> = {};
    for (const [m, v] of Object.entries(mirrored.perPerson)) perPerson[m] = v === 0 ? 0 : -v;
    return { perPerson, yourShare: mirrored.yourShare === 0 ? 0 : -mirrored.yourShare };
  }

  const perPerson: Record<string, number> = {};
  let totalOthers = 0;
  for (const m of split.members) {
    const amt = split.custom?.[m] ?? 0;
    perPerson[m] = amt;
    totalOthers += amt;
  }
  return { perPerson, yourShare: Math.max(0, total - totalOthers) };
}

/**
 * Reaproveita a divisão de outra linha (ex.: a compra original de um estorno,
 * ou a parcela 1/10 para as seguintes) num novo valor. `equal` e `full` não
 * dependem do valor e voltam iguais; em `custom`, cada valor é escalado pela
 * proporção |novo| ÷ |original| e arredondado em centavos.
 */
export function scaleSplit(split: Split, fromAmount: number, toAmount: number): Split {
  if (split.type !== 'custom' || !split.custom) return { ...split, members: [...split.members] };
  const ratio = fromAmount === 0 ? 0 : Math.abs(toAmount) / Math.abs(fromAmount);
  const custom: Record<string, number> = {};
  for (const [m, v] of Object.entries(split.custom)) {
    custom[m] = Math.round(Math.abs(v) * ratio * 100) / 100;
  }
  return { type: 'custom', members: [...split.members], custom };
}

export function getTotalOwed(
  expenses: Array<{ amount: number; split?: Split }>,
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const e of expenses) {
    if (!e.split) continue;
    const result = calculateSplit(e.amount, e.split);
    for (const [personId, amt] of Object.entries(result.perPerson)) {
      map[personId] = (map[personId] ?? 0) + amt;
    }
  }
  return map;
}
