import React, { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import type { Category, Card, Expense } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';

interface ExpenseItemProps {
  expense: Expense;
  category?: Category;
  card?: Card;
  onPress: () => void;
  onDelete?: () => void;
}

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function fmtDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

export function ExpenseItem({ expense, category, card, onPress, onDelete }: ExpenseItemProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const hasBadges = !!card || !!expense.split;

  const renderRightActions = () => (
    <Pressable
      onPress={() => { swipeableRef.current?.close(); onDelete?.(); }}
      style={{
        backgroundColor: colors.error,
        borderRadius: 20,
        marginLeft: 8,
        alignItems: 'center',
        justifyContent: 'center',
        width: 72,
      }}
    >
      <Icon name="delete-outline" size={24} color="#FFFFFF" />
      <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginTop: 2 }}>Excluir</Text>
    </Pressable>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={onDelete ? renderRightActions : undefined}
      overshootRight={false}
      friction={2}
    >
      <Pressable
        onPress={onPress}
        style={{
          backgroundColor: colors.surfaceContainer,
          borderRadius: 20,
          padding: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 13,
              backgroundColor: category?.color ?? colors.outline,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon
              name={(category?.icon ?? 'shape-outline') as any}
              size={23}
              color="#FFFFFF"
            />
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{ fontSize: 15, fontWeight: '500', color: colors.onSurface }}
            >
              {expense.title}
            </Text>
            <Text style={{ fontSize: 12.5, color: colors.onSurfaceVariant }}>
              {fmtDate(expense.date)} · {category?.label ?? 'Sem categoria'}
            </Text>
          </View>

          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.onSurface }}>
              {fmtCurrency(expense.amount)}
            </Text>
            {expense.installments && (
              <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>
                {expense.installments.current}/{expense.installments.count}x
              </Text>
            )}
          </View>
        </View>

        {hasBadges && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 11, paddingLeft: 57 }}>
            {card && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.surfaceHigh,
                  borderRadius: 8,
                  paddingVertical: 4,
                  paddingHorizontal: 9,
                }}
              >
                <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: card.color }} />
                <Text style={{ fontSize: 11.5, color: colors.onSurfaceVariant, fontWeight: '500' }}>{card.name}</Text>
              </View>
            )}
            {expense.split && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.tertiaryContainer,
                  borderRadius: 8,
                  paddingVertical: 4,
                  paddingHorizontal: 9,
                }}
              >
                <Icon name="account-group-outline" size={14} color={colors.onTertiaryContainer} />
                <Text style={{ fontSize: 11.5, color: colors.onTertiaryContainer, fontWeight: '500' }}>
                  {expense.split.members.length} {expense.split.members.length === 1 ? 'pessoa' : 'pessoas'}
                </Text>
              </View>
            )}
          </View>
        )}
      </Pressable>
    </Swipeable>
  );
}
