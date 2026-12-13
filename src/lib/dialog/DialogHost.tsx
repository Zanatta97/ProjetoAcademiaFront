import { Dialog } from '@/components/ui';
import { useReducedMotion } from '@/hooks/useReducedMotion';

import { useDialogStore } from './dialog';

/**
 * Desenha o popup da vez. Existe um só, no `_layout` raiz e fora do `Stack`: vale para as telas
 * logadas e de login, e a navegação não leva o popup junto nem o deixa preso.
 */
export function DialogHost() {
  const current = useDialogStore((state) => state.queue[0]?.request);
  const settle = useDialogStore((state) => state.settle);
  const reducedMotion = useReducedMotion();

  if (!current) {
    return null;
  }

  return (
    <Dialog
      dialogKey={current.id}
      title={current.title}
      message={current.message}
      icon={current.icon}
      confirmLabel={current.confirmLabel}
      cancelLabel={current.cancelLabel ?? undefined}
      destructive={current.destructive}
      animated={!reducedMotion}
      onConfirm={() => settle(current.id, true)}
      onCancel={() => settle(current.id, false)}
    />
  );
}
