/**
 * IMC = peso (kg) ÷ altura (m)². O app mostra o valor da API (`GET /api/profile/bmi`) quando há;
 * esta função é o fallback (ex.: sem rede e sem cache do IMC) e a fonte do rótulo da faixa.
 */

export type BmiCategory =
  'underweight' | 'normal' | 'overweight' | 'obesityClass1' | 'obesityClass2' | 'obesityClass3';

/** Faixas da OMS para adultos, em português. */
export const bmiCategoryLabels: Record<BmiCategory, string> = {
  underweight: 'Abaixo do peso',
  normal: 'Peso normal',
  overweight: 'Sobrepeso',
  obesityClass1: 'Obesidade grau I',
  obesityClass2: 'Obesidade grau II',
  obesityClass3: 'Obesidade grau III',
};

/** IMC arredondado a 2 casas, como a API. Peso ou altura ausente ou inválido devolve `null`. */
export function calculateBmi(
  weightKg: number | null | undefined,
  heightCm: number | null | undefined,
): number | null {
  if (weightKg == null || heightCm == null) {
    return null;
  }
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return null;
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 100) / 100;
}

/** Faixa do IMC: < 18,5 · 18,5–24,9 · 25–29,9 · 30–34,9 · 35–39,9 · ≥ 40. */
export function classifyBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  if (bmi < 35) return 'obesityClass1';
  if (bmi < 40) return 'obesityClass2';
  return 'obesityClass3';
}

/** Rótulo em português da faixa do IMC (ex.: `"Peso normal"`). */
export function getBmiLabel(bmi: number): string {
  return bmiCategoryLabels[classifyBmi(bmi)];
}
