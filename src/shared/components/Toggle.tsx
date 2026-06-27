import React, { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { colors } from '@/constants/theme';

interface ToggleProps {
  value: boolean;
  onToggle: () => void;
}

export function Toggle({ value, onToggle }: ToggleProps) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [value, anim]);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [3, 23] });
  const bg = anim.interpolate({ inputRange: [0, 1], outputRange: [colors.surfaceHighest, colors.primary] });

  return (
    <Pressable onPress={onToggle}>
      <Animated.View
        style={{
          width: 48,
          height: 28,
          borderRadius: 100,
          backgroundColor: bg,
          justifyContent: 'center',
        }}
      >
        <Animated.View
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: '#FFFFFF',
            transform: [{ translateX }],
          }}
        />
      </Animated.View>
    </Pressable>
  );
}
