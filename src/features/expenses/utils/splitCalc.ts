import type { Split } from '@/shared/types';

export interface SplitResult {
  perPerson: Record<string, number>;
  yourShare: number;
}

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
  const perPerson: Record<string, number> = {};
  let totalOthers = 0;
  for (const m of split.members) {
    const amt = split.custom?.[m] ?? 0;
    perPerson[m] = amt;
    totalOthers += amt;
  }
  return { perPerson, yourShare: Math.max(0, total - totalOthers) };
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
