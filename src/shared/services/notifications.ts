import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Card } from '@/shared/types';

const CHANNEL_ID = 'card-invoices';
const CLOSING_HOUR = 9;

/** Rota aberta quando o usuário toca na notificação (CTA). */
export const INVOICE_NOTIFICATION_URL = '/(tabs)/cards';

// Como a notificação se comporta com o app aberto.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Cria o canal (Android) e pede permissão. Retorna se ficou autorizado.
 */
export async function registerForNotifications(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Faturas de cartão',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  return status === 'granted';
}

/**
 * Reagenda (de forma idempotente) uma notificação mensal por cartão, no dia do
 * fechamento da fatura às 09:00, com CTA para abrir o app.
 */
export async function syncCardInvoiceNotifications(cards: Card[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const card of cards) {
    if (!card.closingDay) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Fatura do ${card.name} fechou 📑`,
        body: 'Toque para se organizar: confira o valor e cobre quem te deve.',
        data: { url: INVOICE_NOTIFICATION_URL, cardId: card.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: card.closingDay,
        hour: CLOSING_HOUR,
        minute: 0,
        channelId: CHANNEL_ID,
      },
    });
  }
}
