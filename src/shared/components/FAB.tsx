import React from 'react';
import { Pressable, Text } from 'react-native';
import { colors } from '@/constants/theme';
import { Icon } from './Icon';

interface FABProps {
  label: string;
  onPress: () => void;
}

export function FAB({ label, onPress }: FABProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        position: 'absolute',
        right: 18,
        bottom: 16,
        zIndex: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        backgroundColor: colors.primaryContainer,
        borderRadius: 18,
        paddingHorizontal: 20,
        height: 58,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 22,
        elevation: 8,
      }}
    >
      <Icon name="plus" size={24} color={colors.onPrimaryContainer} />
      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onPrimaryContainer }}>
        {label}
      </Text>
    </Pressable>
  );
}
