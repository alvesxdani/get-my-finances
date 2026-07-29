import React from 'react';
import { ReportsScreen } from '@/features/reports/ReportsScreen';
import { useAppData } from '@/shared/context/AppDataContext';

export default function Reports() {
  const { expenses, categories, people, cards, filterInvoiceKey, filterPersonId, filterSearch } = useAppData();
  return (
    <ReportsScreen
      expenses={expenses}
      categories={categories}
      people={people}
      cards={cards}
      filterInvoiceKey={filterInvoiceKey}
      filterPersonId={filterPersonId}
      filterSearch={filterSearch}
    />
  );
}
