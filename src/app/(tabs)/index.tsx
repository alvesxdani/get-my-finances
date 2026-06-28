import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { DashboardScreen } from '@/features/dashboard/DashboardScreen';
import { ExpenseDetailModal } from '@/features/expenses/components/ExpenseDetailModal';
import { AddExpenseModal } from '@/features/expenses/components/AddExpenseModal';
import { useAppData } from '@/shared/context/AppDataContext';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { signOut } from '@/features/auth/services/authService';
import type { Expense } from '@/shared/types';

export default function Dashboard() {
  const { expenses, categories, cards, people, expensesLoading, updateExpense, deleteExpense, addPerson } = useAppData();
  const { user } = useAuth();
  const router = useRouter();
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const handleLogout = () => {
    Alert.alert('Sair', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => { signOut(); } },
    ]);
  };

  return (
    <>
      <DashboardScreen
        expenses={expenses}
        categories={categories}
        people={people}
        cards={cards}
        loading={expensesLoading}
        userName={user?.displayName ?? null}
        userPhoto={user?.photoURL ?? null}
        onLogout={handleLogout}
        onSeeAll={() => router.push('/(tabs)/expenses')}
        onExpensePress={(e) => setSelectedExpense(e)}
      />
      <ExpenseDetailModal
        visible={!!selectedExpense}
        expense={selectedExpense}
        category={categories.find((c) => c.id === selectedExpense?.categoryId)}
        card={cards.find((c) => c.id === selectedExpense?.cardId) ?? undefined}
        people={people}
        onClose={() => setSelectedExpense(null)}
        onEdit={() => {
          const target = selectedExpense;
          setSelectedExpense(null);
          setEditingExpense(target);
        }}
        onDelete={async () => {
          if (selectedExpense) await deleteExpense(selectedExpense.id);
          setSelectedExpense(null);
        }}
      />
      <AddExpenseModal
        visible={!!editingExpense}
        expense={editingExpense}
        onClose={() => setEditingExpense(null)}
        onSave={async (data) => {
          if (editingExpense) await updateExpense(editingExpense.id, data);
        }}
        categories={categories}
        cards={cards}
        people={people}
        onAddPerson={addPerson}
      />
    </>
  );
}
