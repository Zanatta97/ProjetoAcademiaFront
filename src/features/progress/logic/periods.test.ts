import { PERIODS, isPeriodId, periodRange } from './periods';

describe('periodRange', () => {
  it('4 semanas são 28 dias contando hoje', () => {
    expect(periodRange('4w', '2026-12-05')).toEqual({
      startDate: '2026-11-08',
      endDate: '2026-12-05',
    });
  });

  it('meses recuam no calendário, a partir do dia seguinte', () => {
    expect(periodRange('3m', '2026-12-05')).toEqual({
      startDate: '2026-09-06',
      endDate: '2026-12-05',
    });
    expect(periodRange('6m', '2026-12-05').startDate).toBe('2026-06-06');
  });

  it('1 ano atravessa o ano', () => {
    expect(periodRange('1y', '2026-12-05').startDate).toBe('2025-12-06');
    expect(periodRange('1y', '2027-01-15').startDate).toBe('2026-01-16');
  });

  it('dia que não existe no mês de destino vira o último dia do mês', () => {
    // 31/05 menos 3 meses seria 31/02: vale 28/02, e o período começa no dia seguinte.
    expect(periodRange('3m', '2026-05-31').startDate).toBe('2026-03-01');
  });

  it('recusa data fora do formato', () => {
    expect(() => periodRange('4w', '05/12/2026')).toThrow('Data inválida');
  });
});

describe('PERIODS', () => {
  it('na ordem do seletor', () => {
    expect(PERIODS.map((period) => period.label)).toEqual([
      '4 semanas',
      '3 meses',
      '6 meses',
      '1 ano',
    ]);
  });

  it('isPeriodId valida o parâmetro da rota', () => {
    expect(isPeriodId('6m')).toBe(true);
    expect(isPeriodId('2y')).toBe(false);
    expect(isPeriodId(undefined)).toBe(false);
  });
});
