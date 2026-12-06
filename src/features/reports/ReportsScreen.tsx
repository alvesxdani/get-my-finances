import React, { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import type { Card, Category, Expense, Person } from '@/shared/types';
import { colors } from '@/constants/theme';
import { Toggle } from '@/shared/components/Toggle';
import { Icon } from '@/shared/components/Icon';
import { getCurrentInvoiceKey, getExpenseInvoiceSlice } from '@/features/expenses/utils/invoicePeriod';
import { filterExpenses, type FilteredExpense } from '@/features/expenses/hooks/useExpenseFilters';
import { calculateSplit } from '@/features/expenses/utils/splitCalc';
import { escapeHtml, safeFileName } from './utils/escapeHtml';

interface ReportsScreenProps {
  expenses: Expense[];
  categories: Category[];
  people: Person[];
  cards: Card[];
  filterInvoiceKey: string;
  filterPersonId: string | null;
  filterSearch: string;
}

type Scope = 'current' | 'all' | 'filtered';

const SCOPE_OPTIONS: { id: Scope; label: string; sub: string }[] = [
  { id: 'current', label: 'Fatura atual', sub: 'Despesas da fatura ainda aberta de cada cartão' },
  { id: 'all', label: 'Todas as despesas', sub: 'Todo o histórico cadastrado' },
  { id: 'filtered', label: 'Com filtros aplicados', sub: 'Período selecionado na tela de despesas' },
];

function fmtCurrency(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function buildHTML(
  items: FilteredExpense[],
  categories: Category[],
  people: Person[],
  incDiv: boolean,
  periodLabel: string,
  personId: string | null,
) {
  const personName = personId ? people.find((p) => p.id === personId)?.name : undefined;
  const shareLabel = personName ?? 'Sua parte';

  // A divisão é definida sobre o valor TOTAL da compra; aqui entra só a parte
  // que cabe nesta parcela, então escalamos pela fração dela (1 para compras
  // à vista ou fora de parcelamento).
  const shareOf = (e: FilteredExpense['expense'], amount: number) => {
    if (!e.split) return null;
    const factor = e.amount ? amount / e.amount : 0;
    const result = calculateSplit(e.amount, e.split);
    const share = personId ? result.perPerson[personId] : result.yourShare;
    return (share ?? 0) * factor;
  };

  const rows = items.map(({ expense: e, amount, installmentAt }) => {
    const cat = categories.find((c) => c.id === e.categoryId);
    const d = new Date(e.date + 'T12:00:00');
    const dateStr = `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    const installStr = e.installments ? ` (${installmentAt ?? e.installments.current}/${e.installments.count}x)` : '';
    const share = incDiv ? shareOf(e, amount) : null;
    const shareCell = incDiv
      ? `<td style="text-align:right;font-weight:600;color:${share !== null ? '#1F9D55' : '#787680'}">${share !== null ? fmtCurrency(share) : '—'}</td>`
      : '';
    return `<tr>
      <td>${dateStr}</td>
      <td>${escapeHtml(e.title)}</td>
      <td>${escapeHtml(cat?.label ?? '—')}</td>
      <td style="text-align:right;font-weight:600">${fmtCurrency(amount)}${installStr}</td>
      ${shareCell}
    </tr>`;
  }).join('');

  const total = items.reduce((s, { amount }) => s + amount, 0);
  const shareTotal = incDiv ? items.reduce((s, { expense: e, amount }) => s + (shareOf(e, amount) ?? 0), 0) : 0;

  return `<!DOCTYPE html><html><head><meta charset="utf-8">
  <style>
    body{font-family:Roboto,sans-serif;padding:32px;color:#1B1B21;max-width:800px;margin:0 auto}
    h1{font-size:24px;color:#5145CD;margin-bottom:4px}
    .period{font-size:14px;color:#47464F;margin-bottom:24px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th{background:#E5DEFF;color:#170564;padding:10px 12px;text-align:left;font-weight:600}
    td{padding:10px 12px;border-bottom:1px solid #C8C5D2}
    tr:nth-child(even) td{background:#F5F2FB}
    .total-row td{font-weight:700;font-size:15px;border-top:2px solid #5145CD;color:#1B1B21;background:#FFFFFF !important}
    .footer{margin-top:24px;font-size:11px;color:#787680;text-align:right}
  </style></head><body>
  <h1>Relatório de Despesas — Get My Finances</h1>
  <p class="period">${escapeHtml(periodLabel)}</p>
  <table>
    <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th style="text-align:right">Valor</th>${incDiv ? `<th style="text-align:right">${escapeHtml(shareLabel)}</th>` : ''}</tr></thead>
    <tbody>${rows}
    <tr class="total-row"><td colspan="3">Total</td><td style="text-align:right">${fmtCurrency(total)}</td>${incDiv ? `<td style="text-align:right">${fmtCurrency(shareTotal)}</td>` : ''}</tr>
    </tbody>
  </table>
  <p class="footer">Gerado pelo Get My Finances em ${new Date().toLocaleDateString('pt-BR')}</p>
  </body></html>`;
}

/** Apaga PDFs de relatórios anteriores do cache (contêm dados financeiros). */
async function purgeOldReports() {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return;
  try {
    const names = await FileSystem.readDirectoryAsync(dir);
    await Promise.all(
      names
        .filter((n) => n.startsWith('GetMyFinances-') && n.endsWith('.pdf'))
        .map((n) => FileSystem.deleteAsync(`${dir}${n}`, { idempotent: true })),
    );
  } catch {
    // Limpeza best-effort.
  }
}

export function ReportsScreen({
  expenses, categories, people, cards, filterInvoiceKey, filterPersonId, filterSearch,
}: ReportsScreenProps) {
  const currentKey = getCurrentInvoiceKey();

  // Há filtros ativos na tela de despesas? (mês diferente do atual, pessoa ou busca)
  const filtersActive = filterInvoiceKey !== currentKey || filterPersonId !== null || filterSearch.trim() !== '';

  const [scope, setScope] = useState<Scope>(filtersActive ? 'filtered' : 'current');
  const [incDiv, setIncDiv] = useState(true);
  const [incParc, setIncParc] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Ao abrir a tela, reflete os filtros ativos da tela de despesas.
  useFocusEffect(
    useCallback(() => {
      setScope(filtersActive ? 'filtered' : 'current');
    }, [filtersActive]),
  );

  const filteredExpenses: FilteredExpense[] = (() => {
    if (scope === 'current') {
      return expenses.flatMap((expense) => {
        const slice = getExpenseInvoiceSlice(expense, cards, currentKey);
        return slice ? [{ expense, amount: slice.amount, installmentAt: slice.installmentAt }] : [];
      });
    }
    if (scope === 'filtered') return filterExpenses(expenses, cards, filterInvoiceKey, filterPersonId, filterSearch);
    return expenses.map((expense) => ({ expense, amount: expense.amount, installmentAt: expense.installments?.current }));
  })();

  const total = filteredExpenses.reduce((s, { amount }) => s + amount, 0);

  const personName = filterPersonId ? people.find((p) => p.id === filterPersonId)?.name : undefined;
  const filteredScopeCount = filterExpenses(expenses, cards, filterInvoiceKey, filterPersonId, filterSearch).length;
  const periodLabel = scope === 'current'
    ? 'Fatura atual'
    : scope === 'filtered'
      ? `Filtrado${personName ? ` · ${personName}` : ''}`
      : 'Todas as despesas';

  const fileName = `GetMyFinances-${safeFileName(periodLabel) || 'relatorio'}.pdf`;

  // Compartilhar (iOS, ou fallback se o "Abrir com" falhar).
  const shareFallback = async (fileUri: string) => {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, { mimeType: 'application/pdf', dialogTitle: 'Compartilhar relatório', UTI: 'com.adobe.pdf' });
    } else {
      Alert.alert('PDF gerado', `Arquivo salvo em: ${fileUri}`);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await purgeOldReports();
      const html = buildHTML(filteredExpenses, categories, people, incDiv, periodLabel, scope === 'filtered' ? filterPersonId : null);
      const { uri } = await Print.printToFileAsync({ html });

      // Renomeia para um nome amigável.
      let fileUri = uri;
      try {
        const dest = `${FileSystem.cacheDirectory}${fileName}`;
        await FileSystem.copyAsync({ from: uri, to: dest });
        await FileSystem.deleteAsync(uri, { idempotent: true });
        fileUri = dest;
      } catch {
        fileUri = uri;
      }

      if (Platform.OS === 'android') {
        try {
          // Gera um content:// URI e abre o "Abrir com" do Android já com
          // permissão de leitura para o app escolhido (flag 1 = GRANT_READ_URI_PERMISSION).
          const contentUri = await FileSystem.getContentUriAsync(fileUri);
          await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: contentUri,
            flags: 1,
            type: 'application/pdf',
          });
          return;
        } catch {
          // Se nenhum app abrir, cai para o compartilhamento.
          await shareFallback(fileUri);
          return;
        }
      }

      await shareFallback(fileUri);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível gerar o PDF.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ padding: 18, paddingBottom: 10 }}>
        <Text style={{ fontSize: 26, fontWeight: '600', color: colors.onSurface }}>Relatórios</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 0, paddingBottom: 60 }}>
        <Text style={sectionLabel}>O que exportar</Text>
        <View style={{ gap: 9 }}>
          {SCOPE_OPTIONS.map((o) => (
            <Pressable
              key={o.id}
              onPress={() => setScope(o.id)}
              style={{
                flexDirection: 'row', alignItems: 'center', gap: 13,
                borderWidth: 1.5, borderColor: scope === o.id ? colors.primary : colors.outlineVariant,
                backgroundColor: scope === o.id ? colors.primaryContainer : 'transparent',
                borderRadius: 16, padding: 14,
              }}
            >
              <Icon
                name={scope === o.id ? 'radiobox-marked' : 'radiobox-blank'}
                size={22}
                color={scope === o.id ? colors.primary : colors.onSurfaceVariant}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '500', color: colors.onSurface }}>{o.label}</Text>
                <Text style={{ fontSize: 12, color: colors.onSurfaceVariant }}>
                  {o.id === 'filtered' && filtersActive
                    ? `${filteredScopeCount} ${filteredScopeCount === 1 ? 'despesa' : 'despesas'}${personName ? ` · ${personName}` : ''}`
                    : o.sub}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>

        <Text style={[sectionLabel, { marginTop: 22 }]}>Incluir no PDF</Text>
        <View style={{ backgroundColor: colors.surfaceContainer, borderRadius: 16, paddingHorizontal: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
            <Text style={{ fontSize: 14, color: colors.onSurface }}>Detalhes de divisão</Text>
            <Toggle value={incDiv} onToggle={() => setIncDiv((v) => !v)} />
          </View>
          <View style={{ height: 1, backgroundColor: colors.outlineVariant, opacity: 0.5 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
            <Text style={{ fontSize: 14, color: colors.onSurface }}>Parcelas futuras</Text>
            <Toggle value={incParc} onToggle={() => setIncParc((v) => !v)} />
          </View>
        </View>

        {/* Preview */}
        <View style={{ marginTop: 22, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.outlineVariant, padding: 18, backgroundColor: colors.surfaceLow }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Icon name="file-pdf-box" size={18} color={colors.onSurfaceVariant} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.onSurfaceVariant, letterSpacing: 0.5 }}>PRÉVIA DO RELATÓRIO</Text>
          </View>
          <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}>{periodLabel}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
            <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>Despesas</Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.onSurface }}>{filteredExpenses.length}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={{ fontSize: 13, color: colors.onSurfaceVariant }}>Total</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.onSurface }}>{fmtCurrency(total)}</Text>
          </View>
        </View>

        <Pressable
          onPress={handleExport}
          disabled={exporting || filteredExpenses.length === 0}
          style={{
            marginTop: 20, backgroundColor: filteredExpenses.length > 0 ? colors.primary : colors.surfaceHigh,
            borderRadius: 100, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          }}
        >
          <Icon name="download" size={20} color={filteredExpenses.length > 0 ? colors.onPrimary : colors.onSurfaceVariant} />
          <Text style={{ fontSize: 15, fontWeight: '600', color: filteredExpenses.length > 0 ? colors.onPrimary : colors.onSurfaceVariant }}>
            {exporting ? 'Gerando PDF…' : 'Exportar PDF'}
          </Text>
        </Pressable>

        <Text style={{ fontSize: 11.5, color: colors.onSurfaceVariant, lineHeight: 16, marginTop: 10, paddingHorizontal: 4 }}>
          Ao exportar, você poderá escolher em qual app abrir o PDF (Drive, Adobe, etc.) e salvá-lo de lá.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const sectionLabel = { fontSize: 13, fontWeight: '600' as const, color: colors.onSurface, marginBottom: 10, marginLeft: 4 };
