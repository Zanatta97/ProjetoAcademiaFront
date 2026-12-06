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

/**
 * Chave de erro da API (já em camelCase por `getFieldErrors`) → caminho do react-hook-form:
 * `exercises[0].plannedSets[1].targetRepsMax` → `exercises.0.plannedSets.1.targetRepsMax`.
 * O prefixo `$.` dos erros de leitura do JSON (`$.exercises[0]`) sai.
 */
export function toFormFieldPath(apiKey: string): string {
  return apiKey
    .replace(/^\$\.?/, '')
    .replace(/\[(\d+)\]/g, '.$1')
    .replace(/^\./, '');
}

/**
 * Decide em que campo do formulário cada erro aparece: recebe o caminho já convertido por
 * `toFormFieldPath` e devolve o campo, ou `null` para o erro ir à faixa geral.
 */
export type FieldPathResolver<TValues extends FieldValues> = (path: string) => Path<TValues> | null;

/**
 * Versão de `applyFieldErrors` para formulários com listas (ex.: ficha → exercícios → séries), em
 * que os campos não cabem numa lista fixa. Cada chave da API passa por `toFormFieldPath` e pelo
 * `resolve` do formulário. Devolve `true` se algum campo recebeu erro.
 */
export function applyNestedFieldErrors<TValues extends FieldValues>(
  error: unknown,
  resolve: FieldPathResolver<TValues>,
  setError: UseFormSetError<TValues>,
): boolean {
  const fieldErrors = getFieldErrors(error);
  let applied = false;

  for (const [key, message] of Object.entries(fieldErrors)) {
    const field = resolve(toFormFieldPath(key));
    if (field) {
      setError(field, { type: 'server', message }, { shouldFocus: !applied });
      applied = true;
    }
  }
  return applied;
}
