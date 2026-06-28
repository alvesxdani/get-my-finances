import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useExpenses } from '@/features/expenses/hooks/useExpenses';
import { useCards } from '@/features/cards/hooks/useCards';
import { usePeople } from '@/features/people/hooks/usePeople';
import { AppDataContext } from '@/shared/context/AppDataContext';
import { getCurrentInvoiceKey } from '@/features/expenses/utils/invoicePeriod';
import { useCardNotifications } from '@/features/cards/hooks/useCardNotifications';
import { useNotificationObserver } from '@/shared/hooks/useNotificationObserver';

export default function TabsLayout() {
  const { user } = useAuth();
  const userId = user?.uid ?? null;

  const { expenses, categories, loading: expensesLoading, addExpense, updateExpense, deleteExpense } = useExpenses(userId);
  const { cards, loading: cardsLoading, addCard, deleteCard } = useCards(userId);
  const { people, loading: peopleLoading, addPerson, updatePerson, deletePerson } = usePeople(userId);

  const [filterInvoiceKey, setFilterInvoiceKey] = useState(getCurrentInvoiceKey());
  const [filterPersonId, setFilterPersonId] = useState<string | null>(null);
  const [filterSearch, setFilterSearch] = useState('');

  useNotificationObserver();
  useCardNotifications(cards, cardsLoading);

  return (
    <AppDataContext.Provider
      value={{
        userId, expenses, categories, cards, people,
        expensesLoading, cardsLoading, peopleLoading,
        filterInvoiceKey, setFilterInvoiceKey,
        filterPersonId, setFilterPersonId,
        filterSearch, setFilterSearch,
        addExpense, updateExpense, deleteExpense, addCard, deleteCard, addPerson, updatePerson, deletePerson,
      }}
    >
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.onSurfaceVariant,
          tabBarStyle: {
            backgroundColor: colors.surfaceContainer,
            borderTopColor: colors.outlineVariant,
            height: 84,
            paddingTop: 12,
            paddingBottom: 20,
          },
          tabBarLabelStyle: { fontSize: 11.5, fontWeight: '600' },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Resumo',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'view-dashboard' : 'view-dashboard-outline'} size={23} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="expenses"
          options={{
            title: 'Despesas',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'receipt' : 'receipt-outline'} size={23} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="cards"
          options={{
            title: 'Cartões',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'credit-card' : 'credit-card-outline'} size={23} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="people"
          options={{
            title: 'Pessoas',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'account-group' : 'account-group-outline'} size={23} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Relatórios',
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? 'file-chart' : 'file-chart-outline'} size={23} color={color} />
            ),
          }}
        />
      </Tabs>
    </AppDataContext.Provider>
  );
}
