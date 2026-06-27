import React, { useEffect, useRef } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { colors } from '@/constants/theme';

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: colors.surfaceHigh, opacity },
        style,
      ]}
    />
  );
}

/** Linha de item de lista (despesas / pessoas): avatar + duas linhas + valor */
export function SkeletonListItem() {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        backgroundColor: colors.surfaceContainer,
        borderRadius: 20,
        padding: 14,
      }}
    >
      <Skeleton width={44} height={44} borderRadius={13} />
      <View style={{ flex: 1, gap: 7 }}>
        <Skeleton width="55%" height={14} />
        <Skeleton width="35%" height={11} />
      </View>
      <Skeleton width={60} height={16} />
    </View>
  );
}

/** Cartão (tela de cartões): retângulo grande + bloco de fatura */
export function SkeletonCard() {
  return (
    <View>
      <Skeleton width="100%" height={150} borderRadius={20} />
      <View
        style={{
          backgroundColor: colors.surfaceContainer,
          borderRadius: 18,
          padding: 16,
          marginTop: -12,
          paddingTop: 24,
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Skeleton width={80} height={13} />
          <Skeleton width={90} height={15} />
        </View>
        <Skeleton width="100%" height={7} borderRadius={5} />
      </View>
    </View>
  );
}
