import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';

interface IconProps {
  name: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  size?: number;
  color?: string | ColorValue;
}

export function Icon({ name, size = 24, color = '#1B1B21' }: IconProps) {
  return <MaterialCommunityIcons name={name} size={size} color={color as string} />;
}
