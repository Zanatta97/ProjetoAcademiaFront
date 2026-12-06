/** Contas de escala dos gráficos de linha (peso, carga), sem depender da biblioteca. */

/**
 * Início do eixo Y para a linha não ficar achatada no topo: um pouco abaixo do menor valor,
 * arredondado para baixo em múltiplo de 5. Nunca negativo; sem valores, 0.
 */
export function chartYAxisOffset(values: readonly number[]): number {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) {
    return 0;
  }
  const min = Math.min(...finite);
  const max = Math.max(...finite);
  const padding = Math.max((max - min) * 0.25, 1);
  return Math.max(0, Math.floor((min - padding) / 5) * 5);
}

/**
 * Mostra um rótulo do eixo X a cada `n` pontos, para no máximo `maxLabels` rótulos (o último ponto
 * sempre tem rótulo). Devolve o índice → mostrar?
 */
export function shouldShowLabel(index: number, total: number, maxLabels = 6): boolean {
  if (total <= maxLabels) {
    return true;
  }
  const every = Math.ceil(total / maxLabels);
  return index === total - 1 || (index % every === 0 && total - 1 - index >= every / 2);
}
