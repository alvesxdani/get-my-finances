import React, { useEffect, useRef } from 'react';
import { Animated, Text } from 'react-native';
import { colors } from '@/constants/theme';
import { Icon } from './Icon';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (message) {
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.delay(2200),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [message, opacity]);

  if (!message) return null;

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 100,
        zIndex: 40,
        backgroundColor: colors.onSurface,
        borderRadius: 14,
        padding: 14,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 30,
        elevation: 10,
        opacity,
      }}
    >
      <Icon name="check-circle-outline" size={20} color={colors.primary} />
      <Text style={{ fontSize: 13.5, color: colors.surface, flex: 1 }}>{message}</Text>
    </Animated.View>
  );
}
