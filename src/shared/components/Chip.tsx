import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { Icon } from './Icon';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Icon>['name'];
  small?: boolean;
}

export function Chip({ label, active = false, onPress, icon, small = false }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.outlineVariant,
        backgroundColor: active ? colors.primaryContainer : 'transparent',
        borderRadius: 100,
        paddingHorizontal: small ? 13 : 14,
        paddingVertical: small ? 7 : 8,
        flexShrink: 0,
      }}
    >
      {active && !icon && (
        <Icon name="check" size={small ? 15 : 16} color={colors.onPrimaryContainer} />
      )}
      {icon && (
        <Icon name={icon} size={small ? 15 : 16} color={active ? colors.onPrimaryContainer : colors.onSurfaceVariant} />
      )}
      <Text
        style={{
          fontSize: small ? 12.5 : 13,
          fontWeight: '500',
          color: active ? colors.onPrimaryContainer : colors.onSurface,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
