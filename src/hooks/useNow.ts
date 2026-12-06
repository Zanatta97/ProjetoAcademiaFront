import { useEffect, useState } from 'react';

/**
 * Relógio da tela: devolve o instante atual e re-renderiza a cada `intervalMs` (padrão 1 s).
 * Serve só para exibir tempo calculado de um instante gravado (descanso, duração do treino); nada
 * é contado aqui. Com `enabled: false`, para de tiquetaquear.
 */
export function useNow(intervalMs = 1000, enabled = true): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!enabled) {
      return;
    }
    // Atualiza na hora ao (re)ativar: o valor guardado pode estar velho.
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [intervalMs, enabled]);

  return now;
}
