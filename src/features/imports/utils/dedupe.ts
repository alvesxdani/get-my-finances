import type { ImportSource, Installments } from '@/shared/types';
import { sha256Hex } from '@/shared/utils/sha256';

/**
 * Deduplicação de linhas importadas (relatório, seção 5.3).
 *
 * Cada linha vira um documento com ID determinístico, gravado com
 * `setDoc(..., { merge: true })`: reimportar o mesmo arquivo ou ressincronizar
 * nunca duplica, e o merge preserva `split`/`categoryId`/`review`.
 *
 * - Open Finance: `of_{transaction.id}`
 * - OFX:          `ofx_{cardId}_{FITID}`
 * - CSV/PDF:      `fp_{sha256(cardId|invoiceKey|data|centavos|descrição|n/m|ocorrência)}`
 */

// Marcador de parcela dentro da descrição: "PARC 02/10", "PARCELA 2 DE 10", "2/10".
const INSTALLMENT_IN_DESC_RE =
  /(?:\bPARC(?:ELA)?\.?\s*(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\b)|(?:\b(\d{1,2})\s*\/\s*(\d{1,2})\b)/;

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Lê "Parcela n/m" de uma descrição de fatura, quando existe.
 * Só aceita 1 ≤ n ≤ m e m ≥ 2, para não confundir com datas do tipo "31/12".
 */
export function extractInstallmentFromDescription(description: string): Installments | undefined {
  const match = stripAccents(description).toUpperCase().match(INSTALLMENT_IN_DESC_RE);
  if (!match) return undefined;
  const current = Number(match[1] ?? match[3]);
  const count = Number(match[2] ?? match[4]);
  if (count < 2 || current < 1 || current > count) return undefined;
  return { count, current };
}

/**
 * Descrição canônica para comparar linhas: sem acentos, maiúscula, sem o
 * marcador de parcela, só letras/dígitos separados por um espaço.
 */
export function normalizeDescription(description: string): string {
  return stripAccents(description)
    .toUpperCase()
    .replace(new RegExp(INSTALLMENT_IN_DESC_RE.source, 'g'), ' ')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

/** Valor em centavos inteiros (evita diferenças de ponto flutuante no hash). */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export interface FingerprintInput {
  cardId: string;
  /** Competência "YYYY-MM". */
  invoiceKey: string;
  /** "YYYY-MM-DD" */
  date: string;
  amount: number;
  description: string;
  installments?: Installments;
}

function fingerprintBase(input: FingerprintInput): string {
  const inst = input.installments ? `${input.installments.current}/${input.installments.count}` : '-';
  return [
    input.cardId,
    input.invoiceKey,
    input.date,
    String(toCents(input.amount)),
    normalizeDescription(input.description),
    inst,
  ].join('|');
}

/**
 * Hash estável de uma linha. `occurrence` é o índice (0, 1, 2…) entre linhas
 * idênticas do mesmo arquivo, para não fundir dois cafés iguais no mesmo dia.
 */
export function fingerprint(input: FingerprintInput, occurrence = 0): string {
  return sha256Hex(`${fingerprintBase(input)}|${occurrence}`);
}

/**
 * Fingerprints de todas as linhas de um arquivo, na ordem recebida, já com a
 * ocorrência de cada linha repetida. Reimportar o mesmo arquivo gera a mesma
 * lista.
 */
export function fingerprintRows(rows: FingerprintInput[]): string[] {
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const base = fingerprintBase(row);
    const occurrence = seen.get(base) ?? 0;
    seen.set(base, occurrence + 1);
    return fingerprint(row, occurrence);
  });
}

const MAX_ID_PART = 500;

/**
 * Parte de ID segura para o Firestore e injetiva: escapa tudo o que não é
 * letra/dígito/`-` (inclusive `/` e o separador `_`). Partes muito longas viram
 * hash.
 */
export function safeIdPart(value: string): string {
  const encoded = encodeURIComponent(value).replace(
    /[!'()*._~]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return encoded.length > MAX_ID_PART ? `h${sha256Hex(value)}` : encoded;
}

export function openFinanceExpenseId(transactionId: string): string {
  return `of_${safeIdPart(transactionId)}`;
}

export function ofxExpenseId(cardId: string, fitId: string): string {
  return `ofx_${safeIdPart(cardId)}_${safeIdPart(fitId)}`;
}

export function fingerprintExpenseId(fp: string): string {
  return `fp_${fp}`;
}

/**
 * ID do documento de uma linha importada: usa o ID do banco quando a origem
 * tem um estável (Open Finance, OFX com FITID) e cai no fingerprint nos
 * demais casos.
 */
export function importedExpenseId(params: {
  source: ImportSource;
  cardId: string;
  fingerprint: string;
  externalId?: string;
}): string {
  const externalId = params.externalId?.trim();
  if (externalId && params.source === 'openfinance') return openFinanceExpenseId(externalId);
  if (externalId && params.source === 'ofx') return ofxExpenseId(params.cardId, externalId);
  return fingerprintExpenseId(params.fingerprint);
}
