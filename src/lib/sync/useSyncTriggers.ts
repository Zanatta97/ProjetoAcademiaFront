import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncPendingUploads } from './pendingQueue';

/**
 * Dispara o envio da fila ao abrir o app (com a sessão já lida) e sempre que o app volta do
 * segundo plano. Falhas ficam na fila: não há o que mostrar aqui.
 */
export function useSyncTriggers(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    void syncPendingUploads().catch(() => undefined);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncPendingUploads().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [enabled]);
}
