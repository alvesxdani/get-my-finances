import React, { useCallback, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardVisual } from './components/CardVisual';
import { AddCardModal } from './components/AddCardModal';
import type { Card, Expense } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { Toast } from '@/shared/components/Toast';
import { FAB } from '@/shared/components/FAB';
import { SkeletonCard } from '@/shared/components/Skeleton';

interface CardsScreenProps {
  cards: Card[];
  expenses: Expense[];
  loading?: boolean;
  onAddCard: (data: Omit<Card, 'id'>) => Promise<void>;
  onDeleteCard: (id: string) => Promise<void>;
}

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function getCardInvoiceTotal(card: Card, expenses: Expense[]): number {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const closingDate = new Date(year, month, card.closingDay);
  const start = new Date(year, closingDate < now ? month - 1 : month - 2, card.closingDay + 1);
  const end = closingDate < now ? closingDate : new Date(year, month - 1, card.closingDay);

  return expenses
    .filter((e) => {
      if (e.cardId !== card.id) return false;
      const d = new Date(e.date + 'T12:00:00');
      return d >= start && d <= end;
    })
    .reduce((sum, e) => sum + e.amount, 0);
}

export function CardsScreen({ cards, expenses, loading, onAddCard, onDeleteCard }: CardsScreenProps) {
  const [addVisible, setAddVisible] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);
  const swipeableRefs = useRef<Record<string, Swipeable | null>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDelete = async (id: string) => {
    swipeableRefs.current[id]?.close();
    await onDeleteCard(id);
    showToast('Cartão excluído');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ padding: 18, paddingBottom: 12 }}>
        <Text style={{ fontSize: 26, fontWeight: '500', color: colors.onSurface }}>Cartões</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingTop: 0, gap: 18, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        {loading && cards.length === 0 && (
          <>
            {Array.from({ length: 2 }).map((_, i) => <SkeletonCard key={i} />)}
          </>
        )}
        {!loading && cards.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Icon name="credit-card-outline" size={46} color={colors.outline} />
            <Text style={{ fontSize: 14, color: colors.onSurfaceVariant, marginTop: 8 }}>Nenhum cartão cadastrado</Text>
          </View>
        )}
        {cards.map((card) => {
          const invoiceTotal = getCardInvoiceTotal(card, expenses);
          const usedPct = card.limit > 0 ? Math.min(invoiceTotal / card.limit, 1) : 0;
          return (
            <Swipeable
              key={card.id}
              ref={(r) => { swipeableRefs.current[card.id] = r; }}
              overshootRight={false}
              friction={2}
              renderRightActions={() => (
                <Pressable
                  onPress={() => handleDelete(card.id)}
                  style={{
                    backgroundColor: colors.error,
                    borderRadius: 20,
                    marginLeft: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 80,
                  }}
                >
                  <Icon name="delete-outline" size={24} color="#FFFFFF" />
                  <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginTop: 2 }}>Excluir</Text>
                </Pressable>
              )}
            >
              <View>
                <CardVisual card={card} />
                <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 14, paddingHorizontal: 16, marginTop: -12, paddingTop: 24 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>Fatura atual</Text>
                    <Text style={{ fontSize: 17, fontWeight: '700', color: colors.onSurface }}>{fmtCurrency(invoiceTotal)}</Text>
                  </View>
                  {card.limit > 0 && (
                    <>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 6 }}>
                        <Text style={{ fontSize: 11.5, color: colors.onSurfaceVariant }}>Limite usado</Text>
                        <Text style={{ fontSize: 11.5, color: colors.onSurfaceVariant }}>{fmtCurrency(invoiceTotal)} / {fmtCurrency(card.limit)}</Text>
                      </View>
                      <View style={{ height: 7, borderRadius: 5, backgroundColor: colors.surfaceHigh, overflow: 'hidden' }}>
                        <View style={{ height: '100%', borderRadius: 5, backgroundColor: card.color, width: `${usedPct * 100}%` }} />
                      </View>
                    </>
                  )}
                </View>
              </View>
            </Swipeable>
          );
        })}
      </ScrollView>

      <FAB label="Cartão" onPress={() => setAddVisible(true)} />

      <AddCardModal visible={addVisible} onClose={() => setAddVisible(false)} onSave={onAddCard} />
      <Toast message={toast} />
    </SafeAreaView>
  );
}
