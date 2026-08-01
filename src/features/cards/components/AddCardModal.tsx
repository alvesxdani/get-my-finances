import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CardVisual } from './CardVisual';
import type { Card } from '@/shared/types';
import { colors } from '@/constants/theme';
import { CARD_COLORS } from '@/constants/categories';
import { Icon } from '@/shared/components/Icon';

type Brand = Card['brand'];
const BRANDS: Brand[] = ['Visa', 'Mastercard', 'Elo', 'Amex', 'Hipercard'];

interface AddCardModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: Omit<Card, 'id'>) => Promise<void>;
}

export function AddCardModal({ visible, onClose, onSave }: AddCardModalProps) {
  const [name, setName] = useState('');
  const [last4, setLast4] = useState('');
  const [limitDigits, setLimitDigits] = useState('');

  const limitDisplay = limitDigits ? (() => {
    const [int, dec] = (parseInt(limitDigits, 10) / 100).toFixed(2).split('.');
    return int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
  })() : '';
  const handleLimitChange = (text: string) => setLimitDigits(text.replace(/\D/g, ''));
  const [brand, setBrand] = useState<Brand>('Visa');
  const [colorIdx, setColorIdx] = useState(0);
  const [closingDay, setClosingDay] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedColor = CARD_COLORS[colorIdx].color;

  const handleDayChange = (text: string, setter: (v: string) => void) => {
    setter(text.replace(/\D/g, '').slice(0, 2));
  };

  const closingNum = parseInt(closingDay) || 0;
  const dueNum = parseInt(dueDay) || 0;
  const daysValid = closingNum >= 1 && closingNum <= 28 && dueNum >= 1 && dueNum <= 28 && closingNum < dueNum;
  const canSave = name.trim() && last4.trim().length === 4 && daysValid;

  const reset = () => {
    setName(''); setLast4(''); setLimitDigits(''); setBrand('Visa');
    setColorIdx(0); setClosingDay(''); setDueDay(''); setSaving(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        last4: last4.trim(),
        brand,
        color: selectedColor,
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
        limit: limitDigits ? parseInt(limitDigits, 10) / 100 : 0,
      });
      reset();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      {/* O Modal do RN cria uma nova hierarquia nativa no iOS; sem este
      SafeAreaProvider próprio, os insets de safe area ficam zerados e o
      cabeçalho fica atrás da status bar. */}
      <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingBottom: 6 }}>
          <Pressable onPress={handleClose} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={24} color={colors.onSurface} />
          </Pressable>
          <Text style={{ flex: 1, fontSize: 20, fontWeight: '600', color: colors.onSurface }}>Novo cartão</Text>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 32 }}>
            <CardVisual
              card={{ name: name || 'Nome do cartão', brand, last4: last4 || '0000', color: selectedColor, closingDay: parseInt(closingDay) || 0, dueDay: parseInt(dueDay) || 0 }}
            />

            <View>
              <Text style={label}>Nome do cartão</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Ex.: Nubank, Itaú…" placeholderTextColor={colors.outline} style={input} />
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={label}>Últimos 4 dígitos</Text>
                <TextInput value={last4} onChangeText={(t) => setLast4(t.replace(/\D/g, '').slice(0, 4))} placeholder="0000" placeholderTextColor={colors.outline} keyboardType="numeric" style={[input, { letterSpacing: 3 }]} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={label}>Limite</Text>
                <TextInput value={limitDisplay} onChangeText={handleLimitChange} placeholder="0,00" placeholderTextColor={colors.outline} keyboardType="number-pad" caretHidden selection={{ start: limitDisplay.length, end: limitDisplay.length }} style={input} />
              </View>
            </View>

            <View>
              <Text style={label}>Bandeira</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {BRANDS.map((b) => (
                  <TouchableOpacity
                    key={b}
                    activeOpacity={0.7}
                    onPress={() => setBrand(b)}
                    style={{
                      borderWidth: 1,
                      borderColor: brand === b ? colors.primary : colors.outlineVariant,
                      backgroundColor: brand === b ? colors.primaryContainer : 'transparent',
                      borderRadius: 100,
                      paddingVertical: 8,
                      paddingHorizontal: 15,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '500', color: brand === b ? colors.onPrimaryContainer : colors.onSurface }}>{b}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View>
              <Text style={label}>Cor</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {CARD_COLORS.map((c, i) => (
                  <Pressable
                    key={c.color}
                    onPress={() => setColorIdx(i)}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: c.color,
                      borderWidth: colorIdx === i ? 3 : 0,
                      borderColor: colors.surface,
                      shadowColor: c.color,
                      shadowOpacity: colorIdx === i ? 0.6 : 0,
                      shadowRadius: 4,
                      shadowOffset: { width: 0, height: 0 },
                      elevation: colorIdx === i ? 4 : 0,
                    }}
                  />
                ))}
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={label}>Dia que fecha</Text>
                <TextInput
                  value={closingDay}
                  onChangeText={(t) => handleDayChange(t, setClosingDay)}
                  placeholder="28"
                  placeholderTextColor={colors.outline}
                  keyboardType="numeric"
                  style={[input, closingDay && dueDay && (closingNum >= dueNum || closingNum > 28) ? { borderColor: colors.error } : null]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={label}>Dia que vence</Text>
                <TextInput
                  value={dueDay}
                  onChangeText={(t) => handleDayChange(t, setDueDay)}
                  placeholder="5"
                  placeholderTextColor={colors.outline}
                  keyboardType="numeric"
                  style={[input, closingDay && dueDay && (closingNum >= dueNum || dueNum > 28) ? { borderColor: colors.error } : null]}
                />
              </View>
            </View>
            {closingDay && dueDay && (closingNum >= dueNum || closingNum > 28 || dueNum > 28) && (
              <Text style={{ fontSize: 12, color: colors.error, marginTop: -6 }}>
                {closingNum > 28 || dueNum > 28
                  ? 'Os dias devem ser entre 1 e 28'
                  : 'O dia que fecha deve ser menor que o dia que vence'}
              </Text>
            )}
          </ScrollView>

          <View style={{ padding: 18, paddingBottom: Platform.OS === 'ios' ? 0 : 18, borderTopWidth: 1, borderTopColor: colors.outlineVariant }}>
            <Pressable
              onPress={handleSave}
              disabled={!canSave || saving}
              style={{ backgroundColor: canSave ? colors.primary : colors.surfaceHigh, borderRadius: 100, padding: 16, alignItems: 'center' }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: canSave ? colors.onPrimary : colors.onSurfaceVariant }}>
                Salvar cartão
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const label = { fontSize: 12, fontWeight: '600' as const, color: colors.onSurfaceVariant, marginBottom: 7 };
const input = {
  borderWidth: 1,
  borderColor: colors.outlineVariant,
  backgroundColor: colors.surfaceLowest,
  borderRadius: 14,
  padding: 14,
  fontSize: 15,
  color: colors.onSurface,
};
