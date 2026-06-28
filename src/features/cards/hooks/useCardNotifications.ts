import { useEffect } from 'react';
import { registerForNotifications, syncCardInvoiceNotifications } from '@/shared/services/notifications';
import type { Card } from '@/shared/types';

/**
 * Pede permissão de notificação e (re)agenda os avisos de fechamento de fatura
 * sempre que os cartões mudam.
 */
export function useCardNotifications(cards: Card[], loading: boolean) {
  // Reagenda apenas quando algo relevante para a notificação muda.
  const signature = cards.map((c) => `${c.id}:${c.closingDay}:${c.name}`).join('|');

  useEffect(() => {
    if (loading) return;
    let active = true;

    (async () => {
      const granted = await registerForNotifications();
      if (granted && active) {
        await syncCardInvoiceNotifications(cards);
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, loading]);
}
