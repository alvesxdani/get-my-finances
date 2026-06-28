import React from 'react';
import { useRouter } from 'expo-router';
import { ExpensesScreen } from '@/features/expenses/ExpensesScreen';
import { useAppData } from '@/shared/context/AppDataContext';

export default function Expenses() {
  const { userId, expenses, categories, cards, people, expensesLoading, addExpense, updateExpense, deleteExpense, addPerson } = useAppData();
  const router = useRouter();

  if (!userId) return null;

  return (
    <ExpensesScreen
      userId={userId}
      expenses={expenses}
      categories={categories}
      cards={cards}
      people={people}
      loading={expensesLoading}
      onAddExpense={addExpense}
      onUpdateExpense={updateExpense}
      onDeleteExpense={deleteExpense}
      onAddPerson={addPerson}
      onNavigateReports={() => router.push('/(tabs)/reports')}
    />
  );
}
