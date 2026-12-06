import { chartYAxisOffset, shouldShowLabel } from '@/utils/chart';

describe('chartYAxisOffset', () => {
  it('começa um pouco abaixo do menor valor, em múltiplo de 5', () => {
    expect(chartYAxisOffset([80.2, 81, 82.5])).toBe(75);
    expect(chartYAxisOffset([20, 40, 60])).toBe(10);
  });

  it('nunca negativo e 0 sem valores', () => {
    expect(chartYAxisOffset([2, 3])).toBe(0);
    expect(chartYAxisOffset([])).toBe(0);
    expect(chartYAxisOffset([Number.NaN])).toBe(0);
  });
});

describe('shouldShowLabel', () => {
  it('com poucos pontos, todos têm rótulo', () => {
    expect([0, 1, 2].map((index) => shouldShowLabel(index, 3))).toEqual([true, true, true]);
  });

  it('com muitos pontos, no máximo ~6 rótulos, e o último sempre aparece', () => {
    const shown = Array.from({ length: 30 }, (_, index) => shouldShowLabel(index, 30)).filter(
      Boolean,
    );
    expect(shown.length).toBeLessThanOrEqual(7);
    expect(shouldShowLabel(29, 30)).toBe(true);
    expect(shouldShowLabel(0, 30)).toBe(true);
  });
});
