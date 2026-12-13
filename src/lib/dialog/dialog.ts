import type { LucideIcon } from 'lucide-react-native';
import { create } from 'zustand';

interface DialogOptions {
  title: string;
  message?: string;
  /** Passe o componente (`icon={Trash2}`). Sem ele, o popup usa o ícone padrão do tipo. */
  icon?: LucideIcon;
}

export interface ConfirmOptions extends DialogOptions {
  /** Rótulo da ação: um verbo (`Apagar`), não "Sim". */
  confirmLabel: string;
  /** Padrão: `Cancelar`. */
  cancelLabel?: string;
  /** Ação que apaga, encerra ou arquiva: botão e ícone em vermelho. */
  destructive?: boolean;
}

export interface AlertOptions extends DialogOptions {
  /** Padrão: `OK`. */
  confirmLabel?: string;
}

/** Popup na fila, já com os padrões aplicados. */
export interface DialogRequest extends DialogOptions {
  id: number;
  confirmLabel: string;
  /** `null` no aviso, que só tem um botão. */
  cancelLabel: string | null;
  destructive: boolean;
}

interface QueuedDialog {
  request: DialogRequest;
  resolve: (confirmed: boolean) => void;
}

interface DialogState {
  /** Na ordem em que foram pedidos; o primeiro é o que está na tela. */
  queue: QueuedDialog[];
  /** Relógio monotônico (`performance.now`) da última resposta. */
  lastSettledAt: number;
  enqueue: (dialog: QueuedDialog) => void;
  /** Responde o popup `id`. Ignora resposta repetida e toque que ainda era do popup anterior. */
  settle: (id: number, confirmed: boolean) => void;
}

/**
 * Logo depois de uma resposta, o próximo popup da fila aparece no mesmo lugar. O segundo toque de um
 * toque duplo cairia nele, então nada é aceito nesse intervalo, curto demais para alguém ter lido.
 */
export const REPEATED_TAP_MS = 350;

export const useDialogStore = create<DialogState>()((set, get) => ({
  queue: [],
  lastSettledAt: -Infinity,

  enqueue: (dialog) => set({ queue: [...get().queue, dialog] }),

  settle: (id, confirmed) => {
    const { queue, lastSettledAt } = get();
    const [current, ...rest] = queue;
    const now = performance.now();
    if (!current || current.request.id !== id || now - lastSettledAt < REPEATED_TAP_MS) {
      return;
    }
    // Sai da tela antes de avisar quem chamou: a continuação pode navegar ou abrir outro popup.
    set({ queue: rest, lastSettledAt: now });
    current.resolve(confirmed);
  },
}));

let nextId = 1;

function open(options: Omit<DialogRequest, 'id'>): Promise<boolean> {
  return new Promise((resolve) => {
    useDialogStore.getState().enqueue({ request: { ...options, id: nextId++ }, resolve });
  });
}

/**
 * Popup do app, no lugar do `Alert` do `react-native`. Pode ser chamado de qualquer lugar (callback,
 * depois de um `await`, fora de componente); quem desenha é o `DialogHost`, no `_layout` raiz. Se já
 * houver um popup aberto, o novo espera na fila.
 *
 * ```ts
 * const confirmed = await dialog.confirm({
 *   title: 'Apagar registro?',
 *   confirmLabel: 'Apagar',
 *   destructive: true,
 *   icon: Trash2,
 * });
 * if (confirmed) remove();
 * ```
 */
export const dialog = {
  /** `true` só no botão da ação. Cancelar, voltar do Android e toque fora respondem `false`. */
  confirm: ({
    cancelLabel = 'Cancelar',
    destructive = false,
    ...options
  }: ConfirmOptions): Promise<boolean> => open({ ...options, cancelLabel, destructive }),

  /** Termina quando o aviso é fechado, pelo botão ou pelo voltar do Android. */
  alert: async ({ confirmLabel = 'OK', ...options }: AlertOptions): Promise<void> => {
    await open({ ...options, confirmLabel, cancelLabel: null, destructive: false });
  },
};
