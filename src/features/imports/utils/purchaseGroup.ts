import type { Card, Expense, Installments } from '@/shared/types';
import {
  anchoredInvoiceIndex,
  indexToInvoiceKey,
  invoiceIndexOfDate,
  invoiceKeyToIndex,
  isInvoiceKey,
} from '@/features/cards/utils/cardInvoice';
import { sha256Hex } from '@/shared/utils/sha256';
import { normalizeDescription, toCents } from './dedupe';

/**
 * Parcelas importadas (relatório, seção 5.4).
 *
 * O banco entrega uma linha por parcela, em cada fatura, sem um ID que agrupe
 * a compra. `purchaseGroupId` reconstrói esse agrupamento por heurística, para
 * herdar a divisão da 1ª parcela nas seguintes e agrupar na UI.
 */

/**
 * Competência da 1ª parcela, assumindo uma parcela por fatura:
 * `invoiceKey` − (n − 1) meses.
 */
export function firstInstallmentInvoiceKey(invoiceKey: string, installments: Installments): string {
  return indexToInvoiceKey(invoiceKeyToIndex(invoiceKey) - (installments.current - 1));
}

export interface PurchaseGroupInput {
  cardId: string;
  description: string;
  /** Valor DESTA parcela. */
  amount: number;
  installments?: Installments;
  /** Competência desta linha; permite distinguir compras iguais feitas em meses diferentes. */
  invoiceKey?: string;
  /** Data da 1ª parcela ("YYYY-MM-DD"), só quando o banco informa. */
  firstInstallmentDate?: string;
}

/**
 * ID estável que liga as parcelas da mesma compra:
 * hash(cardId | descrição normalizada | nº de parcelas | centavos da parcela
 * | competência da 1ª parcela | data da 1ª parcela). `undefined` para compras à
 * vista, que não têm grupo.
 */
export function purchaseGroupId(input: PurchaseGroupInput): string | undefined {
  const inst = input.installments;
  if (!inst || inst.count < 2) return undefined;
  const parts = [
    input.cardId,
    normalizeDescription(input.description),
    String(inst.count),
    String(Math.abs(toCents(input.amount))),
    isInvoiceKey(input.invoiceKey) ? firstInstallmentInvoiceKey(input.invoiceKey, inst) : '-',
    input.firstInstallmentDate ?? '-',
  ];
  return `pg_${sha256Hex(parts.join('|'))}`;
}

/** Tolerância padrão, em reais, entre a parcela projetada e a importada. */
export const RECONCILE_TOLERANCE = 0.02;

/**
 * `true` se a linha importada parece ser uma parcela de um lançamento manual
 * parcelado: mesmo cartão, mesmo nº de parcelas, valor da parcela dentro da
 * tolerância e 1ª parcela na mesma competência (± 1 mês, porque o banco pode
 * mudar o fechamento). Só sugere o vínculo; quem decide é a usuária.
 */
export function isReconciliationCandidate(
  manual: Expense,
  imported: Expense,
  cards: Card[],
  tolerance = RECONCILE_TOLERANCE,
): boolean {
  if (anchoredInvoiceIndex(manual) !== undefined) return false;
  const importedIdx = anchoredInvoiceIndex(imported);
  if (importedIdx === undefined) return false;
  if (!manual.cardId || manual.cardId !== imported.cardId) return false;

  const mi = manual.installments;
  const ii = imported.installments;
  if (!mi || !ii || mi.count < 2 || mi.count !== ii.count) return false;
  if (Math.abs(Math.abs(manual.amount) / mi.count - Math.abs(imported.amount)) > tolerance + 1e-9) {
    return false;
  }

  const card = cards.find((c) => c.id === manual.cardId);
  if (!card) return false;
  const manualFirstIdx =
    invoiceIndexOfDate(new Date(`${manual.date}T12:00:00`), card.closingDay) - (mi.current - 1);
  const importedFirstIdx = importedIdx - (ii.current - 1);
  return Math.abs(manualFirstIdx - importedFirstIdx) <= 1;
}
