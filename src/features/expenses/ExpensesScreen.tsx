import React, { useState, useCallback } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useExpenseFilters } from './hooks/useExpenseFilters';
import { ExpenseItem } from './components/ExpenseItem';
import { FilterBar } from './components/FilterBar';
import { AddExpenseModal } from './components/AddExpenseModal';
import { ExpenseDetailModal } from './components/ExpenseDetailModal';
import type { Card, Category, Expense, Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { FAB } from '@/shared/components/FAB';
import { Toast } from '@/shared/components/Toast';
import { Icon } from '@/shared/components/Icon';
import { SkeletonListItem } from '@/shared/components/Skeleton';

interface ExpensesScreenProps {
  userId: string;
  expenses: Expense[];
  categories: Category[];
  cards: Card[];
  people: Person[];
  loading?: boolean;
  onAddExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateExpense: (id: string, data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onAddPerson: (name: string, phone: string) => Promise<void>;
  onNavigateReports?: () => void;
}

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function ExpensesScreen({
  userId, expenses, categories, cards, people, loading,
  onAddExpense, onUpdateExpense, onDeleteExpense, onAddPerson, onNavigateReports,
}: ExpensesScreenProps) {
  const filters = useExpenseFilters(expenses);
  const [addVisible, setAddVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async () => {
    if (!selectedExpense) return;
    await onDeleteExpense(selectedExpense.id);
    setSelectedExpense(null);
    showToast('Despesa excluída');
  };

  const handleEditFromDetail = () => {
    const target = selectedExpense;
    setSelectedExpense(null);
    setEditingExpense(target);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, paddingBottom: 8 }}>
        <Text style={{ fontSize: 26, fontWeight: '600', color: colors.onSurface }}>Despesas</Text>
        <Pressable
          onPress={onNavigateReports}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 6,
            borderWidth: 1, borderColor: colors.outlineVariant,
            borderRadius: 100, paddingVertical: 8, paddingHorizontal: 14,
          }}
        >
          <Icon name="export-variant" size={17} color={colors.onSurface} />
          <Text style={{ fontSize: 13, fontWeight: '500', color: colors.onSurface }}>Exportar</Text>
        </Pressable>
      </View>

      <FilterBar
        search={filters.search}
        onSearch={filters.setSearch}
        invoiceKey={filters.invoiceKey}
        onInvoice={filters.setInvoiceKey}
        invoicePeriods={filters.invoicePeriods}
        personId={filters.personId}
        onPerson={filters.setPersonId}
        people={people}
      />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 12 }}>
        <Text style={{ fontSize: 12.5, color: colors.onSurfaceVariant, fontWeight: '500' }}>
          {filters.filtered.length} {filters.filtered.length === 1 ? 'despesa' : 'despesas'}
        </Text>
        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.onSurface }}>
          {fmtCurrency(filters.total)}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, gap: 9, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        {loading && expenses.length === 0 && (
          <>
            {Array.from({ length: 6 }).map((_, i) => <SkeletonListItem key={i} />)}
          </>
        )}
        {!loading && filters.filtered.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 50 }}>
            <Icon name="receipt" size={46} color={colors.outline} />
            <Text style={{ fontSize: 14, color: colors.onSurfaceVariant, marginTop: 8 }}>
              Nenhuma despesa com esses filtros
            </Text>
          </View>
        )}
        {filters.filtered.map(({ expense: e, amount, installmentAt }) => (
          <ExpenseItem
            key={e.id}
            expense={e}
            amount={amount}
            installmentAt={installmentAt}
            category={categories.find((c) => c.id === e.categoryId)}
            card={cards.find((c) => c.id === e.cardId) ?? undefined}
            onPress={() => setSelectedExpense(e)}
            onEdit={() => setEditingExpense(e)}
            onDelete={() => onDeleteExpense(e.id).then(() => showToast('Despesa excluída'))}
          />
        ))}
      </ScrollView>

      <FAB label="Despesa" onPress={() => setAddVisible(true)} />

      <Toast message={toast} />

      <AddExpenseModal
        visible={addVisible || !!editingExpense}
        expense={editingExpense}
        onClose={() => { setAddVisible(false); setEditingExpense(null); }}
        onSave={async (data) => {
          if (editingExpense) {
            await onUpdateExpense(editingExpense.id, data);
            showToast('Despesa atualizada!');
          } else {
            await onAddExpense(data);
            showToast('Despesa adicionada!');
          }
        }}
        categories={categories}
        cards={cards}
        people={people}
        onAddPerson={onAddPerson}
      />

      <ExpenseDetailModal
        visible={!!selectedExpense}
        expense={selectedExpense}
        category={categories.find((c) => c.id === selectedExpense?.categoryId)}
        card={cards.find((c) => c.id === selectedExpense?.cardId) ?? undefined}
        people={people}
        onClose={() => setSelectedExpense(null)}
        onEdit={handleEditFromDetail}
        onDelete={handleDelete}
      />
    </SafeAreaView>
  );
}
