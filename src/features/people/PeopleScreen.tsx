import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PersonItem } from './components/PersonItem';
import { PersonSheet } from './components/PersonSheet';
import type { Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { FAB } from '@/shared/components/FAB';
import { SkeletonListItem } from '@/shared/components/Skeleton';

interface PeopleScreenProps {
  people: Person[];
  owedMap: Record<string, number>;
  loading?: boolean;
  onAddPerson: (name: string, phone: string) => Promise<void>;
  onUpdatePerson: (id: string, name: string, phone: string) => Promise<void>;
  onDeletePerson: (id: string) => Promise<void>;
}

export function PeopleScreen({ people, owedMap, loading, onAddPerson, onUpdatePerson, onDeletePerson }: PeopleScreenProps) {
  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  const openEdit = (p: Person) => { setSelectedPerson(p); setSheetVisible(true); };
  const openNew = () => { setSelectedPerson(null); setSheetVisible(true); };

  const handleSave = async (name: string, phone: string) => {
    if (selectedPerson) {
      await onUpdatePerson(selectedPerson.id, name, phone);
    } else {
      await onAddPerson(name, phone);
    }
  };

  const handleDelete = selectedPerson ? () => onDeletePerson(selectedPerson.id) : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ padding: 18, paddingBottom: 12 }}>
        <Text style={{ fontSize: 26, fontWeight: '500', color: colors.onSurface }}>Pessoas</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 18, paddingTop: 0, gap: 9, paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} tintColor={colors.primary} />}
      >
        {loading && people.length === 0 && (
          <>
            {Array.from({ length: 4 }).map((_, i) => <SkeletonListItem key={i} />)}
          </>
        )}
        {!loading && people.length === 0 && (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Icon name="account-group-outline" size={46} color={colors.outline} />
            <Text style={{ fontSize: 14, color: colors.onSurfaceVariant, marginTop: 8 }}>Nenhuma pessoa cadastrada</Text>
          </View>
        )}
        {people.map((p) => (
          <PersonItem key={p.id} person={p} owedAmount={owedMap[p.id]} onPress={() => openEdit(p)} />
        ))}
      </ScrollView>

      <FAB label="Pessoa" onPress={openNew} />

      <PersonSheet
        visible={sheetVisible}
        person={selectedPerson}
        onClose={() => setSheetVisible(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </SafeAreaView>
  );
}
