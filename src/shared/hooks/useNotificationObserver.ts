import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import type { Href } from 'expo-router';

/**
 * Navega para a rota indicada no `data.url` da notificação quando o usuário
 * toca nela — tanto com o app aberto quanto ao abri-lo a partir dela.
 */
export function useNotificationObserver() {
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    function redirect(notification: Notifications.Notification) {
      const url = notification.request.content.data?.url;
      // Só navega para rotas internas conhecidas (evita deep link arbitrário
      // caso um dia a notificação venha de fora do app).
      if (typeof url === 'string' && /^\/\(tabs\)(\/[\w-]+)?$/.test(url)) router.push(url as Href);
    }

    // App aberto a partir da notificação (cold start).
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (mounted && response?.notification) redirect(response.notification);
    });

    // App já aberto (foreground/background).
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      redirect(response.notification);
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [router]);
}
