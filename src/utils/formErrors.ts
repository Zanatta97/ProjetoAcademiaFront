import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { getFieldErrors } from '@/lib/http/problemDetails';

/**
 * Leva os erros de campo da API (`ValidationProblemDetails.errors`) para o react-hook-form.
 * Devolve `true` se algum campo do formulário recebeu erro; com `false`, a tela mostra a mensagem
 * geral na faixa acima do botão.
 */
export function applyFieldErrors<TValues extends FieldValues>(
  error: unknown,
  fields: readonly Path<TValues>[],
  setError: UseFormSetError<TValues>,
): boolean {
  const fieldErrors = getFieldErrors(error);
  let applied = false;

  for (const field of fields) {
    const message = fieldErrors[field];
    if (message) {
      setError(field, { type: 'server', message }, { shouldFocus: !applied });
      applied = true;
    }
  }
  return applied;
}
