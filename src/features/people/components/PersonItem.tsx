import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';

interface PersonItemProps {
  person: Person;
  owedAmount?: number;
  onPress: () => void;
}

export function PersonItem({ person, owedAmount, onPress }: PersonItemProps) {
  const initial = person.name.charAt(0).toUpperCase();

  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        backgroundColor: colors.surfaceContainer,
        borderRadius: 18,
        padding: 13,
        paddingHorizontal: 15,
      }}
    >
      <View
        style={{
          width: 46,
          height: 46,
          borderRadius: 23,
          backgroundColor: person.color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: '600', color: '#FFFFFF' }}>{initial}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '500', color: colors.onSurface }}>{person.name}</Text>
        <Text style={{ fontSize: 12.5, color: colors.onSurfaceVariant }}>{person.phone || 'Sem telefone'}</Text>
      </View>

      {owedAmount !== undefined && owedAmount > 0 && (
        <View style={{ alignItems: 'flex-end', marginRight: 4 }}>
          <Text style={{ fontSize: 10.5, color: colors.onSurfaceVariant }}>te deve</Text>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.success }}>
            R$ {owedAmount.toFixed(2).replace('.', ',')}
          </Text>
        </View>
      )}

      <Icon name="pencil-outline" size={20} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}
