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
}

export interface InvoicePeriod {
  label: string;
  key: string;
  start: Date;
  end: Date;
}
