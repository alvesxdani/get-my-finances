export interface Category {
  id: string;
  label: string;
  icon: string;
  color: string;
}

export interface Card {
  id: string;
  name: string;
  brand: 'Visa' | 'Mastercard' | 'Elo' | 'Amex' | 'Hipercard';
  last4: string;
  color: string;
  closingDay: number;
  dueDay: number;
  limit: number;
  /**
   * Vínculo com a conta do cartão num agregador Open Finance. Escrito só pelo
   * servidor (as regras do Firestore bloqueiam o cliente). Ausente em cartões
   * cadastrados à mão.
   */
  external?: CardExternalRef;
}

export interface CardExternalRef {
  provider: 'pluggy';
  accountId: string;
  itemId: string;
}

export interface Person {
  id: string;
  name: string;
  phone: string;
  color: string;
}

export interface Split {
  type: 'equal' | 'custom' | 'full';
  members: string[];
  custom?: Record<string, number>;
}

export interface Installments {
  count: number;
  current: number;
}

export interface Expense {
  id: string;
  date: string;
  title: string;
  categoryId: string;
  amount: number;
  cardId: string | null;
  installments?: Installments;
  split?: Split;
  createdAt: Date;
  /**
   * Competência "YYYY-MM" (mês do FECHAMENTO) da fatura onde ESTA linha cai.
   * Quando presente, substitui o cálculo por `closingDay` e a despesa NÃO
   * projeta parcelas: `amount` já é o valor desta linha (ex.: uma parcela) e
   * `installments` serve só para exibir "Parcela 3/10". Ausente em
   * lançamentos manuais, que continuam como antes.
   */
  invoiceKey?: string;
  /** Natureza da linha. Ausente = 'purchase'. Em 'refund', `amount` é negativo. */
  kind?: ExpenseKind;
  /** Origem bancária (arquivo ou Open Finance). Ausente em lançamentos manuais. */
  importRef?: ImportRef;
  /** Agrupa as parcelas importadas da mesma compra (heurística, ver `purchaseGroupId`). */
  purchaseGroupId?: string;
  /** Lançamento manual com o qual esta linha importada foi reconciliada. */
  linkedExpenseId?: string;
  /** Caixa de entrada "Para atribuir". Ausente = já tratado (lançamento manual). */
  review?: ExpenseReview;
}

export type ExpenseSource = 'manual' | 'ofx' | 'csv' | 'pdf' | 'openfinance';

export type ImportSource = Exclude<ExpenseSource, 'manual'>;

export type ExpenseKind = 'purchase' | 'refund' | 'fee' | 'interest' | 'iof' | 'annuity' | 'other';

export type ExpenseReview = 'new' | 'done' | 'ignored';

export interface ImportRef {
  source: ImportSource;
  /** FITID (OFX) ou `transaction.id` (Open Finance). */
  externalId?: string;
  /** Hash estável usado para deduplicar (ver `features/imports/utils/dedupe`). */
  fingerprint: string;
  /** `importBatches/{id}` (arquivo) ou execução do sync. */
  batchId?: string;
  /** Descrição como veio do banco, antes de normalizar. */
  rawDescription: string;
  /** Fatura aberta (PENDING) vs. já faturada. */
  status?: 'pending' | 'posted';
}

export type InvoiceStatus = 'open' | 'closed' | 'paid';

/** Fatura oficial do banco. Documento em `users/{uid}/invoices/{cardId}_{YYYY-MM}`. */
export interface Invoice {
  id: string;
  cardId: string;
  /** Competência "YYYY-MM" = mês do FECHAMENTO. */
  invoiceKey: string;
  status: InvoiceStatus;
  /** "YYYY-MM-DD" */
  closingDate?: string;
  /** "YYYY-MM-DD" */
  dueDate?: string;
  /** Total oficial informado pelo banco. */
  totalAmount?: number;
  source: ExpenseSource;
  externalBillId?: string;
  importedAt: Date;
}

export interface InvoicePeriod {
  label: string;
  key: string;
  start: Date;
  end: Date;
}
