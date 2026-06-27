import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Card, Category, Expense, Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { calculateSplit } from '../utils/splitCalc';

interface ExpenseDetailModalProps {
  visible: boolean;
  expense: Expense | null;
  category?: Category;
  card?: Card;
  people: Person[];
  onClose: () => void;
  onDelete: () => void;
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function fmtDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  return `${d.getDate()} de ${MONTH_NAMES[d.getMonth()]} de ${d.getFullYear()}`;
}

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

export function ExpenseDetailModal({ visible, expense, category, card, people, onClose, onDelete }: ExpenseDetailModalProps) {
  if (!expense) return null;

  const splitResult = expense.split ? calculateSplit(expense.amount, expense.split) : null;

  const rows = [
    { label: 'Data', value: fmtDate(expense.date) },
    { label: 'Categoria', value: category?.label ?? '—' },
    { label: 'Cartão', value: card?.name ?? 'Sem cartão' },
    ...(expense.installments
      ? [{ label: 'Parcelas', value: `${expense.installments.current}/${expense.installments.count}` }]
      : []),
  ];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingBottom: 6 }}>
          <Pressable onPress={onClose} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrow-left" size={24} color={colors.onSurface} />
          </Pressable>
          <Text style={{ flex: 1, fontSize: 20, fontWeight: '600', color: colors.onSurface }}>Despesa</Text>
          <Pressable onPress={onDelete} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="delete-outline" size={23} color={colors.error} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
          {/* Hero */}
          <View style={{ alignItems: 'center', paddingVertical: 14, paddingBottom: 22 }}>
            <View style={{
              width: 64, height: 64, borderRadius: 20,
              backgroundColor: category?.color ?? colors.outline,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name={(category?.icon ?? 'shape-outline') as any} size={34} color="#FFFFFF" />
            </View>
            <Text style={{ fontSize: 19, fontWeight: '600', color: colors.onSurface, marginTop: 14 }}>
              {expense.title}
            </Text>
            <Text style={{ fontSize: 34, fontWeight: '700', color: colors.onSurface, marginTop: 4, letterSpacing: -0.5 }}>
              {fmtCurrency(expense.amount)}
            </Text>
          </View>

          {/* Detail rows */}
          <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 18, paddingHorizontal: 16 }}>
            {rows.map((r, i) => (
              <View
                key={r.label}
                style={{
                  flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                  paddingVertical: 13,
                  borderBottomWidth: i < rows.length - 1 ? 1 : 0,
                  borderBottomColor: colors.outlineVariant,
                  gap: 12,
                }}
              >
                <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>{r.label}</Text>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.onSurface, textAlign: 'right' }}>{r.value}</Text>
              </View>
            ))}
          </View>

          {/* Split detail */}
          {expense.split && splitResult && (
            <View style={{ marginTop: 18 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.onSurface, marginBottom: 10, marginLeft: 4 }}>
                Divisão · {expense.split.type === 'equal' ? 'Partes iguais' : 'Personalizado'}
              </Text>
              <View style={{ backgroundColor: colors.tertiaryContainer, borderRadius: 18, paddingHorizontal: 16 }}>
                {expense.split.members.map((memberId, i) => {
                  const p = people.find((x) => x.id === memberId);
                  const amt = splitResult.perPerson[memberId] ?? 0;
                  return (
                    <View
                      key={memberId}
                      style={{
                        flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11,
                        borderBottomWidth: i < expense.split!.members.length - 1 ? 1 : 0,
                        borderBottomColor: 'rgba(0,0,0,0.07)',
                      }}
                    >
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.tertiary, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>
                          {(p?.name ?? '?').charAt(0)}
                        </Text>
                      </View>
                      <Text style={{ flex: 1, fontSize: 14, color: colors.onTertiaryContainer }}>
                        {p?.name ?? 'Desconhecido'} te deve
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: colors.onTertiaryContainer }}>
                        {fmtCurrency(amt)}
                      </Text>
                    </View>
                  );
                })}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11 }}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.onTertiaryContainer, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.tertiaryContainer }}>V</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.onTertiaryContainer }}>Sua parte</Text>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.onTertiaryContainer }}>
                    {fmtCurrency(splitResult.yourShare)}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
