import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Opção "reduzir movimento" (no Android, "remover animações") do sistema. O valor chega de forma
 * assíncrona: use num componente montado desde a abertura do app, para já estar pronto ao animar.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (active) setReduced(enabled);
      },
      () => {
        // Sem resposta do sistema, fica a animação padrão.
      },
    );
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
