import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Card, Category, Expense, Person, Split } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';
import { Toggle } from '@/shared/components/Toggle';
import { PersonSheet } from '@/features/people/components/PersonSheet';

interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  categories: Category[];
  cards: Card[];
  people: Person[];
  onAddPerson: (name: string, phone: string) => Promise<void>;
  /** Quando informado, o modal abre em modo de edição já preenchido. */
  expense?: Expense | null;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function fmtCents(digits: string) {
  if (!digits) return '';
  const [int, dec] = (parseInt(digits, 10) / 100).toFixed(2).split('.');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
}

export function AddExpenseModal({
  visible, onClose, onSave, categories, cards, people, onAddPerson, expense,
}: AddExpenseModalProps) {
  const isEdit = !!expense;
  const [rawDigits, setRawDigits] = useState('');
  const [title, setTitle] = useState('');
  const [catId, setCatId] = useState<string | null>(null);
  const [date, setDate] = useState(todayStr());
  const [cardId, setCardId] = useState<string | null>(null);
  const [instOn, setInstOn] = useState(false);
  const [instCount, setInstCount] = useState(2);
  const [splitOn, setSplitOn] = useState(false);
  const [splitMembers, setSplitMembers] = useState<string[]>([]);
  const [splitType, setSplitType] = useState<Split['type']>('equal');
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [personSheetVisible, setPersonSheetVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<TextInput>(null);

  const amountDisplay = fmtCents(rawDigits);
  const totalAmt = rawDigits ? parseInt(rawDigits, 10) / 100 : 0;

  const handleAmountChange = (text: string) => {
    setRawDigits(text.replace(/\D/g, ''));
  };

  const openDatePicker = () => {
    DateTimePickerAndroid.open({
      value: new Date(date + 'T12:00:00'),
      mode: 'date',
      onChange: (event, selected) => {
        if (event.type === 'set' && selected) {
          setDate(selected.toISOString().slice(0, 10));
        }
      },
    });
  };

  const reset = () => {
    setRawDigits(''); setTitle(''); setCatId(null); setDate(todayStr());
    setCardId(null); setInstOn(false); setInstCount(2);
    setSplitOn(false); setSplitMembers([]); setSplitType('equal');
    setCustomAmounts({}); setSaving(false);
  };

  const handleClose = () => { reset(); onClose(); };

  // Ao abrir, preenche os campos a partir da despesa em edição (ou limpa, no modo de adicionar).
  useEffect(() => {
    if (!visible) return;
    if (expense) {
      setRawDigits(String(Math.round(expense.amount * 100)));
      setTitle(expense.title);
      setCatId(expense.categoryId);
      setDate(expense.date);
      setCardId(expense.cardId ?? null);
      setInstOn(!!expense.installments);
      setInstCount(expense.installments?.count ?? 2);
      setSplitOn(!!expense.split);
      setSplitMembers(expense.split?.members ?? []);
      setSplitType(expense.split?.type ?? 'equal');
      setCustomAmounts(
        expense.split?.custom
          ? Object.fromEntries(
              Object.entries(expense.split.custom).map(([k, v]) => [k, String(Math.round(v * 100))]),
            )
          : {},
      );
      setSaving(false);
    } else {
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, expense?.id]);

  const buildSplit = (): Split | undefined => {
    if (!splitOn || splitMembers.length === 0) return undefined;
    if (splitType === 'equal') return { type: 'equal', members: splitMembers };
    if (splitType === 'full') return { type: 'full', members: splitMembers };
    const custom: Record<string, number> = {};
    for (const m of splitMembers) {
      custom[m] = customAmounts[m] ? parseInt(customAmounts[m], 10) / 100 : 0;
    }
    return { type: 'custom', members: splitMembers, custom };
  };

  const canSubmit = title.trim() && rawDigits.length > 0 && totalAmt > 0 && catId;

  const handleSave = async () => {
    if (!canSubmit) return;
    setSaving(true);
    try {
      const split = buildSplit();
      await onSave({
        title: title.trim(),
        amount: totalAmt,
        date,
        categoryId: catId!,
        cardId: cardId ?? null,
        ...(instOn ? { installments: { count: instCount, current: 1 } } : {}),
        ...(split ? { split } : {}),
      });
      reset();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const toggleMember = (id: string) => {
    setSplitMembers((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      onShow={() => { if (!isEdit) setTimeout(() => amountRef.current?.focus(), 100); }}
    >
      {/* O Modal do RN cria uma nova hierarquia nativa no iOS; sem este
      SafeAreaProvider próprio, os insets de safe area ficam zerados e o
      cabeçalho fica atrás da status bar. */}
      <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, paddingBottom: 10 }}>
          <Pressable onPress={handleClose} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={24} color={colors.onSurface} />
          </Pressable>
          <Text style={{ flex: 1, fontSize: 20, fontWeight: '600', color: colors.onSurface }}>{isEdit ? 'Editar despesa' : 'Nova despesa'}</Text>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 18, paddingBottom: 24 }}>
          {/* Amount + Title */}
          <View>
            <View style={{ alignItems: 'center', paddingBottom: 10 }}>
              <Text style={{ fontSize: 13, color: colors.onSurfaceVariant, fontWeight: '500' }}>Valor</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                <Text style={{ fontSize: 24, fontWeight: '600', color: colors.onSurfaceVariant }}>R$</Text>
                <TextInput
                  ref={amountRef}
                  value={amountDisplay}
                  onChangeText={handleAmountChange}
                  placeholder="0,00"
                  placeholderTextColor={colors.outline}
                  keyboardType="number-pad"
                  caretHidden
                  selection={{ start: amountDisplay.length, end: amountDisplay.length }}
                  style={{ fontSize: 46, fontWeight: '700', color: colors.onSurface, minWidth: 120, textAlign: 'center' }}
                />
              </View>
            </View>
            <Text style={fieldLabel}>Título</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ex.: Jantar, Mercado, Uber…"
              placeholderTextColor={colors.outline}
              style={fieldInput}
            />
          </View>

          {/* Category + Date */}
          <View style={{ gap: 18 }}>
            <View>
              <Text style={fieldLabel}>Tipo de despesa</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {categories.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCatId(c.id)}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 6,
                      borderRadius: 100, paddingVertical: 9, paddingHorizontal: 13,
                      backgroundColor: catId === c.id ? c.color : colors.surfaceContainer,
                    }}
                  >
                    <Icon name={c.icon as any} size={17} color={catId === c.id ? '#FFFFFF' : c.color} />
                    <Text style={{ fontSize: 13, fontWeight: '500', color: catId === c.id ? '#FFFFFF' : colors.onSurface }}>{c.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View>
              <Text style={fieldLabel}>Dia que foi realizado</Text>
              <Pressable onPress={openDatePicker} style={[fieldInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                <Text style={{ fontSize: 15, color: colors.onSurface }}>
                  {date.split('-').reverse().join('/')}
                </Text>
                <Icon name="calendar-outline" size={20} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
          </View>

          {/* Card + Installments */}
          <View style={{ gap: 14 }}>
            <View>
              <Text style={fieldLabel}>Cartão de crédito</Text>
              <View style={{ gap: 8 }}>
                <Pressable
                  onPress={() => { setCardId(null); setInstOn(false); }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 12,
                    borderWidth: 1.5, borderColor: cardId === null ? colors.primary : colors.outlineVariant,
                    borderRadius: 14, padding: 13,
                    backgroundColor: cardId === null ? colors.primaryContainer : 'transparent',
                  }}
                >
                  <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: colors.surfaceHigh, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="cash" size={18} color={colors.onSurfaceVariant} />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: cardId === null ? colors.onPrimaryContainer : colors.onSurface }}>
                    Sem cartão (débito/dinheiro)
                  </Text>
                </Pressable>
                {cards.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => setCardId(c.id)}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 12,
                      borderWidth: 1.5, borderColor: cardId === c.id ? colors.primary : colors.outlineVariant,
                      borderRadius: 14, padding: 13,
                      backgroundColor: cardId === c.id ? colors.primaryContainer : 'transparent',
                    }}
                  >
                    <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="credit-card-outline" size={18} color="#FFFFFF" />
                    </View>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: '500', color: cardId === c.id ? colors.onPrimaryContainer : colors.onSurface }}>
                      {c.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {cardId && (
              <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: colors.onSurface }}>Parcelar</Text>
                    <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>Dividir em várias faturas</Text>
                  </View>
                  <Toggle value={instOn} onToggle={() => setInstOn((v) => !v)} />
                </View>
                {instOn && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                      <Pressable
                        onPress={() => setInstCount((c) => Math.max(2, c - 1))}
                        style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon name="minus" size={20} color={colors.onSurface} />
                      </Pressable>
                      <Text style={{ fontSize: 18, fontWeight: '700', color: colors.onSurface, minWidth: 42, textAlign: 'center' }}>{instCount}x</Text>
                      <Pressable
                        onPress={() => setInstCount((c) => Math.min(48, c + 1))}
                        style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Icon name="plus" size={20} color={colors.onSurface} />
                      </Pressable>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>
                      R$ {(totalAmt / instCount).toFixed(2).replace('.', ',')} /mês
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Split */}
          <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
              <View>
                <Text style={{ fontSize: 14, fontWeight: '500', color: colors.onSurface }}>Dividir com alguém</Text>
                <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>Acompanhe quem te deve</Text>
              </View>
              <Toggle value={splitOn} onToggle={() => setSplitOn((v) => !v)} />
            </View>

            {splitOn && (
              <View style={{ paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.outlineVariant, paddingTop: 6 }}>
                <Text style={{ fontSize: 12, color: colors.onSurfaceVariant, marginVertical: 10 }}>Com quem?</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {people.map((p) => {
                    const active = splitMembers.includes(p.id);
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => toggleMember(p.id)}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 7,
                          borderWidth: 1, borderColor: active ? p.color : colors.outlineVariant,
                          borderRadius: 100, paddingVertical: 6, paddingRight: 12, paddingLeft: 6,
                          backgroundColor: active ? `${p.color}22` : 'transparent',
                        }}
                      >
                        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: '#FFFFFF' }}>{p.name.charAt(0)}</Text>
                        </View>
                        <Text style={{ fontSize: 13, fontWeight: '500', color: colors.onSurface }}>{p.name}</Text>
                      </Pressable>
                    );
                  })}
                  <Pressable
                    onPress={() => setPersonSheetVisible(true)}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 6,
                      borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary,
                      borderRadius: 100, paddingVertical: 7, paddingHorizontal: 13,
                    }}
                  >
                    <Icon name="account-plus-outline" size={17} color={colors.primary} />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.primary }}>Nova pessoa</Text>
                  </Pressable>
                </View>

                {splitMembers.length > 0 && (
                  <View style={{ marginTop: 14 }}>
                    <View style={{ flexDirection: 'row', gap: 6, marginBottom: 6 }}>
                      {(['equal', 'full', 'custom'] as const).map((t) => (
                        <Pressable
                          key={t}
                          onPress={() => setSplitType(t)}
                          style={{
                            flex: 1, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 2, alignItems: 'center',
                            backgroundColor: splitType === t ? colors.primaryContainer : colors.surfaceHigh,
                          }}
                        >
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 12, fontWeight: '600', color: splitType === t ? colors.onPrimaryContainer : colors.onSurfaceVariant }}
                          >
                            {t === 'equal' ? 'Iguais' : t === 'custom' ? 'Personalizado' : 'Sem você'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    {splitMembers.map((memberId) => {
                      const p = people.find((x) => x.id === memberId);
                      if (!p) return null;
                      const share = splitType === 'full'
                        ? totalAmt / splitMembers.length
                        : totalAmt / (splitMembers.length + 1);
                      return (
                        <View key={memberId} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 }}>
                          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.color, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>{p.name.charAt(0)}</Text>
                          </View>
                          <Text style={{ flex: 1, fontSize: 14, color: colors.onSurface }}>{p.name}</Text>
                          {splitType === 'custom' ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>R$</Text>
                              <TextInput
                                value={fmtCents(customAmounts[memberId] ?? '')}
                                onChangeText={(v) => setCustomAmounts((prev) => ({ ...prev, [memberId]: v.replace(/\D/g, '') }))}
                                placeholder="0,00"
                                placeholderTextColor={colors.outline}
                                keyboardType="number-pad"
                                caretHidden
                                style={{ width: 90, borderWidth: 1, borderColor: colors.outlineVariant, borderRadius: 9, padding: 7, fontSize: 13, textAlign: 'right', backgroundColor: colors.surfaceLowest, color: colors.onSurface }}
                              />
                            </View>
                          ) : (
                            <Text style={{ fontSize: 14, fontWeight: '600', color: colors.success, minWidth: 78, textAlign: 'right' }}>
                              R$ {share.toFixed(2).replace('.', ',')}
                            </Text>
                          )}
                        </View>
                      );
                    })}

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.outlineVariant, marginTop: 4 }}>
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.onPrimary }}>V</Text>
                      </View>
                      <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: colors.onSurface }}>Você</Text>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: colors.onSurface }}>
                        {splitType === 'equal'
                          ? `R$ ${(totalAmt / (splitMembers.length + 1)).toFixed(2).replace('.', ',')}`
                          : splitType === 'full'
                          ? 'R$ 0,00'
                          : `R$ ${Math.max(0, totalAmt - splitMembers.reduce((s, m) => s + (customAmounts[m] ? parseInt(customAmounts[m], 10) / 100 : 0), 0)).toFixed(2).replace('.', ',')}`
                        }
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>

        <View style={{ padding: 18, paddingBottom: Platform.OS === 'ios' ? 0 : 18, borderTopWidth: 1, borderTopColor: colors.outlineVariant, backgroundColor: colors.surface }}>
          <Pressable
            onPress={handleSave}
            disabled={saving || !canSubmit}
            style={{
              borderRadius: 100, paddingVertical: 15, alignItems: 'center',
              backgroundColor: canSubmit ? colors.primary : colors.surfaceHigh,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '600', color: canSubmit ? colors.onPrimary : colors.onSurfaceVariant }}>
              {isEdit ? 'Salvar alterações' : 'Salvar despesa'}
            </Text>
          </Pressable>
        </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      </SafeAreaProvider>

      <PersonSheet
        visible={personSheetVisible}
        onClose={() => setPersonSheetVisible(false)}
        onSave={async (name, phone) => { await onAddPerson(name, phone); }}
      />
    </Modal>
  );
}

const fieldLabel = { fontSize: 12, fontWeight: '600' as const, color: colors.onSurfaceVariant, marginBottom: 7 };
const fieldInput = {
  borderWidth: 1,
  borderColor: colors.outlineVariant,
  backgroundColor: colors.surfaceLowest,
  borderRadius: 14,
  padding: 15,
  fontSize: 15,
  color: colors.onSurface,
};
