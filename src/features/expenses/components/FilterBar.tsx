import React from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import type { Person } from '@/shared/types';
import type { InvoicePeriod } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Chip } from '@/shared/components/Chip';
import { Icon } from '@/shared/components/Icon';

interface FilterBarProps {
  search: string;
  onSearch: (v: string) => void;
  invoiceKey: string;
  onInvoice: (key: string) => void;
  invoicePeriods: InvoicePeriod[];
  personId: string | null;
  onPerson: (id: string | null) => void;
  people: Person[];
}

export function FilterBar({
  search, onSearch,
  invoiceKey, onInvoice, invoicePeriods,
  personId, onPerson, people,
}: FilterBarProps) {
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: colors.surfaceHigh,
          borderRadius: 100,
          paddingHorizontal: 16,
          height: 48,
          marginHorizontal: 18,
          marginBottom: 4,
        }}
      >
        <Icon name="magnify" size={21} color={colors.onSurfaceVariant} />
        <TextInput
          value={search}
          onChangeText={onSearch}
          placeholder="Buscar despesa…"
          placeholderTextColor={colors.outline}
          style={{ flex: 1, fontSize: 15, color: colors.onSurface }}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingVertical: 14, paddingBottom: 4 }}
      >
        {invoicePeriods.map((p) => (
          <Chip
            key={p.key}
            label={p.label}
            active={invoiceKey === p.key}
            onPress={() => onInvoice(p.key)}
          />
        ))}
      </ScrollView>

      {people.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingVertical: 6, paddingBottom: 4 }}
        >
          <Chip
            label="Todos"
            active={personId === null}
            onPress={() => onPerson(null)}
            icon="account-group-outline"
            small
          />
          {people.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              active={personId === p.id}
              onPress={() => onPerson(personId === p.id ? null : p.id)}
              small
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
