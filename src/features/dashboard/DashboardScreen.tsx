import React, { useState, useCallback } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDashboard } from './hooks/useDashboard';
import type { Card, Category, Expense, Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { Skeleton, SkeletonListItem } from '@/shared/components/Skeleton';

interface DashboardScreenProps {
  expenses: Expense[];
  categories: Category[];
  people: Person[];
  loading?: boolean;
  userName?: string | null;
  userPhoto?: string | null;
  onLogout?: () => void;
  onSeeAll: () => void;
  onExpensePress: (e: Expense) => void;
}

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function DashboardScreen({ expenses, categories, people, loading, userName, userPhoto, onLogout, onSeeAll, onExpensePress }: DashboardScreenProps) {
  const { invoiceTotal, owedTotal, yourPart, byCategory, owedPeople, recent, currentKey } = useDashboard(expenses, categories, people);
  const now = new Date();
  const monthLabel = MONTHS[now.getMonth()];
  const faturaCount = expenses.filter((e) => e.date.startsWith(currentKey)).length;
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 22, paddingBottom: 6 }}>
          {userPhoto ? (
            <Image
              source={{ uri: userPhoto }}
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.surfaceHigh }}
            />
          ) : (
            <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 19, fontWeight: '700', color: colors.onPrimary }}>
                {(userName ?? '?').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontSize: 12.5, color: colors.onSurfaceVariant, fontWeight: '500' }}>
              {getGreeting()},
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 18, fontWeight: '600', color: colors.onSurface }}>
              {userName ?? 'Bem-vindo'}
            </Text>
          </View>
          {onLogout && (
            <Pressable
              onPress={onLogout}
              hitSlop={8}
              style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surfaceContainer, alignItems: 'center', justifyContent: 'center' }}
            >
              <Icon name="logout" size={21} color={colors.onSurfaceVariant} />
            </Pressable>
          )}
        </View>

        <View style={{ paddingHorizontal: 22, paddingTop: 8 }}>
          <Text style={{ fontSize: 13, color: colors.onSurfaceVariant, fontWeight: '500' }}>
            {DAYS[now.getDay()]}, {now.getDate()} de {monthLabel}
          </Text>
          <Text style={{ fontSize: 26, fontWeight: '500', color: colors.onSurface, marginTop: 2 }}>Resumo</Text>
        </View>

        {/* Summary hero card */}
        <View
          style={{
            marginHorizontal: 18,
            marginTop: 10,
            borderRadius: 26,
            padding: 22,
            backgroundColor: colors.primary,
            overflow: 'hidden',
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.6,
            shadowRadius: 28,
            elevation: 10,
          }}
        >
          <View style={{ position: 'absolute', right: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.10)' }} />
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', fontWeight: '500' }}>
            Fatura atual · {monthLabel}
          </Text>
          {loading && expenses.length === 0 ? (
            <View style={{ height: 46, justifyContent: 'center', marginTop: 4 }}>
              <Skeleton width={180} height={34} borderRadius={10} style={{ backgroundColor: 'rgba(255,255,255,0.25)' }} />
            </View>
          ) : (
            <Text style={{ fontSize: 38, fontWeight: '700', letterSpacing: -1, marginTop: 4, color: '#FFFFFF' }}>
              {fmtCurrency(invoiceTotal)}
            </Text>
          )}
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
            {faturaCount} {faturaCount === 1 ? 'despesa' : 'despesas'} neste mês
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, padding: 10, paddingHorizontal: 12 }}>
              <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>Você recebe</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }}>{fmtCurrency(owedTotal)}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, padding: 10, paddingHorizontal: 12 }}>
              <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>Sua parte</Text>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#FFFFFF', marginTop: 1 }}>{fmtCurrency(yourPart)}</Text>
            </View>
          </View>
        </View>

        {/* Category breakdown */}
        {byCategory.length > 0 && (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.onSurface }}>Gastos por categoria</Text>
            </View>
            <View style={{ paddingHorizontal: 18, gap: 14 }}>
              {byCategory.map((c) => (
                <View key={c.catId} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon name={c.icon as any} size={21} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                      <Text style={{ fontSize: 14, fontWeight: '500', color: colors.onSurface }}>{c.label}</Text>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.onSurface }}>{fmtCurrency(c.amount)}</Text>
                    </View>
                    <View style={{ height: 7, borderRadius: 5, backgroundColor: colors.surfaceHigh, overflow: 'hidden' }}>
                      <View style={{ height: '100%', borderRadius: 5, backgroundColor: c.color, width: `${c.pct}%` }} />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Owed people */}
        {owedPeople.length > 0 && (
          <>
            <View style={{ paddingHorizontal: 22, paddingTop: 26, paddingBottom: 12 }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.onSurface }}>Pessoas te devem</Text>
            </View>
            <View style={{ paddingHorizontal: 18, gap: 10 }}>
              {owedPeople.map(({ person, amount }) => person && (
                <View key={person.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 13, paddingHorizontal: 15 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: person.color, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#FFFFFF' }}>{person.name.charAt(0)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '500', color: colors.onSurface }}>{person.name}</Text>
                    <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>Divisão de despesas</Text>
                  </View>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: colors.success }}>{fmtCurrency(amount)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Recent expenses */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingTop: 26, paddingBottom: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.onSurface }}>Últimas despesas</Text>
          <Pressable onPress={onSeeAll}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>Ver todas</Text>
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: 18, gap: 8 }}>
          {loading && expenses.length === 0 && (
            <>
              {Array.from({ length: 4 }).map((_, i) => <SkeletonListItem key={i} />)}
            </>
          )}
          {!loading && recent.length === 0 && (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text style={{ fontSize: 14, color: colors.onSurfaceVariant }}>Nenhuma despesa ainda</Text>
            </View>
          )}
          {recent.map((e) => {
            const cat = categories.find((c) => c.id === e.categoryId);
            return (
              <Pressable
                key={e.id}
                onPress={() => onExpensePress(e)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.surfaceContainer, borderRadius: 18, padding: 12, paddingHorizontal: 14 }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: cat?.color ?? colors.outline, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon name={(cat?.icon ?? 'shape-outline') as any} size={21} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '500', color: colors.onSurface }}>{e.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>{cat?.label ?? '—'}</Text>
                </View>
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}>
                  {fmtCurrency(e.amount)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
