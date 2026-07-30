import React, { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import type { Category, Card, Expense } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';

interface ExpenseItemProps {
  expense: Expense;
  /** Valor a exibir para o período em foco; padrão: valor total da despesa. */
  amount?: number;
  /** Parcela referente ao período em foco (ex: 2 de 10); padrão: a parcela gravada na compra. */
  installmentAt?: number;
  category?: Category;
  card?: Card;
  onPress: () => void;
  onEdit?: () => void;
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

export function ExpenseItem({ expense, amount, installmentAt, category, card, onPress, onEdit, onDelete }: ExpenseItemProps) {
  const swipeableRef = useRef<Swipeable>(null);
  const displayAmount = amount ?? expense.amount;
  const hasBadges = !!card || !!expense.split;
  const hasActions = !!onEdit || !!onDelete;

  const renderRightActions = () => (
    <View style={{ flexDirection: 'row', marginLeft: 8, gap: 8 }}>
      {onEdit && (
        <Pressable
          onPress={() => { swipeableRef.current?.close(); onEdit(); }}
          style={{
            backgroundColor: colors.primary,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
          }}
        >
          <Icon name="pencil-outline" size={23} color="#FFFFFF" />
          <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginTop: 2 }}>Editar</Text>
        </Pressable>
      )}
      {onDelete && (
        <Pressable
          onPress={() => { swipeableRef.current?.close(); onDelete(); }}
          style={{
            backgroundColor: colors.error,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            width: 72,
          }}
        >
          <Icon name="delete-outline" size={24} color="#FFFFFF" />
          <Text style={{ fontSize: 11, fontWeight: '600', color: '#FFFFFF', marginTop: 2 }}>Excluir</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={hasActions ? renderRightActions : undefined}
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
              {fmtCurrency(displayAmount)}
            </Text>
            {expense.installments && (
              <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>
                {installmentAt ?? expense.installments.current}/{expense.installments.count}x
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
                  backgroundColor: `${card.color}22`,
                  borderRadius: 8,
                  paddingVertical: 4,
                  paddingHorizontal: 9,
                }}
              >
                <Text style={{ fontSize: 11.5, color: card.color, fontWeight: '600' }}>{card.name}</Text>
              </View>
            )}
            {expense.split && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: colors.secondaryContainer,
                  borderRadius: 8,
                  paddingVertical: 4,
                  paddingHorizontal: 9,
                }}
              >
                <Icon name="account-group-outline" size={14} color={colors.onSecondaryContainer} />
                <Text style={{ fontSize: 11.5, color: colors.onSecondaryContainer, fontWeight: '500' }}>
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
