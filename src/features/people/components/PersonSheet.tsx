import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import type { Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';

interface PersonSheetProps {
  visible: boolean;
  person?: Person | null;
  onClose: () => void;
  onSave: (name: string, phone: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function PersonSheet({ visible, person, onClose, onSave, onDelete }: PersonSheetProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handlePhoneChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 11);
    let formatted = digits;
    if (digits.length > 2) formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length > 7) formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    setPhone(formatted);
  };
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(person?.name ?? '');
      setPhone(person?.phone ?? '');
    }
  }, [visible, person]);

  const canSave = name.trim().length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      await onSave(name.trim(), phone.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    await onDelete();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <KeyboardAvoidingView behavior="padding">
          <Pressable
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 20,
              paddingBottom: 32,
            }}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={{
                width: 34,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.outlineVariant,
                alignSelf: 'center',
                marginBottom: 18,
              }}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: colors.primaryContainer,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name="account-outline" size={21} color={colors.onPrimaryContainer} />
              </View>
              <Text style={{ flex: 1, fontSize: 18, fontWeight: '600', color: colors.onSurface }}>
                {person ? 'Editar pessoa' : 'Nova pessoa'}
              </Text>
              {person && onDelete && (
                <Pressable onPress={handleDelete} style={{ padding: 8 }}>
                  <Icon name="delete-outline" size={22} color={colors.error} />
                </Pressable>
              )}
            </View>

            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant, marginBottom: 7 }}>
              Nome
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex.: Marina"
              placeholderTextColor={colors.outline}
              style={{
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceLowest,
                borderRadius: 14,
                padding: 14,
                fontSize: 15,
                color: colors.onSurface,
                marginBottom: 14,
              }}
            />

            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant, marginBottom: 7 }}>
              Telefone (opcional)
            </Text>
            <TextInput
              value={phone}
              onChangeText={handlePhoneChange}
              placeholder="(11) 99999-9999"
              placeholderTextColor={colors.outline}
              keyboardType="phone-pad"
              style={{
                borderWidth: 1,
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surfaceLowest,
                borderRadius: 14,
                padding: 14,
                fontSize: 15,
                color: colors.onSurface,
                marginBottom: 20,
              }}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={onClose}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: colors.outlineVariant,
                  borderRadius: 100,
                  padding: 14,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                disabled={!canSave || saving}
                style={{
                  flex: 1,
                  backgroundColor: canSave ? colors.primary : colors.surfaceHigh,
                  borderRadius: 100,
                  padding: 14,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '600',
                    color: canSave ? colors.onPrimary : colors.onSurfaceVariant,
                  }}
                >
                  Salvar
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}
