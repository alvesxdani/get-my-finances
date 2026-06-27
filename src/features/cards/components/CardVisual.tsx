import React from 'react';
import { Text, View } from 'react-native';
import type { Card } from '@/shared/types';
import { Icon } from '@/shared/components/Icon';

interface CardVisualProps {
  card: Pick<Card, 'name' | 'brand' | 'last4' | 'color' | 'closingDay' | 'dueDay'>;
  compact?: boolean;
}

export function CardVisual({ card, compact = false }: CardVisualProps) {
  const h = compact ? 120 : 150;

  return (
    <View
      style={{
        borderRadius: 22,
        overflow: 'hidden',
        height: h,
        backgroundColor: card.color,
        padding: 20,
        justifyContent: 'space-between',
        shadowColor: card.color,
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.5,
        shadowRadius: 30,
        elevation: 8,
      }}
    >
      <View
        style={{
          position: 'absolute',
          right: -26,
          bottom: -40,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: 'rgba(255,255,255,0.12)',
        }}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View>
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '500' }}>
            {card.brand}
          </Text>
          <Text style={{ fontSize: compact ? 16 : 19, fontWeight: '700', color: '#FFFFFF', marginTop: 2 }}>
            {card.name}
          </Text>
        </View>
        <Icon name="contactless-payment" size={compact ? 22 : 26} color="rgba(255,255,255,0.9)" />
      </View>

      {!compact && (
        <View>
          <Text style={{ fontSize: 17, letterSpacing: 2, fontWeight: '500', color: '#FFFFFF' }}>
            •••• {card.last4}
          </Text>
          <View style={{ flexDirection: 'row', gap: 20, marginTop: 12 }}>
            <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.85)' }}>
              Fecha dia {card.closingDay}
            </Text>
            <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.85)' }}>
              Vence dia {card.dueDay}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
