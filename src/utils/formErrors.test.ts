import { ApiError } from '@/lib/http/ApiError';

import { applyFieldErrors, applyNestedFieldErrors, toFormFieldPath } from './formErrors';

function validationError(errors: Record<string, string[]>) {
  return new ApiError(400, {
    status: 400,
    title: 'One or more validation errors occurred.',
    errors,
  });
}

describe('toFormFieldPath', () => {
  it('troca índices entre colchetes pela notação de ponto do react-hook-form', () => {
    expect(toFormFieldPath('exercises[0].plannedSets[1].targetRepsMax')).toBe(
      'exercises.0.plannedSets.1.targetRepsMax',
    );
    expect(toFormFieldPath('exercises[0].plannedSets[1].dropTargetReps[2]')).toBe(
      'exercises.0.plannedSets.1.dropTargetReps.2',
    );
    expect(toFormFieldPath('name')).toBe('name');
  });

  it('tira o prefixo "$." dos erros de leitura do JSON', () => {
    expect(toFormFieldPath('$.exercises[0].restSeconds')).toBe('exercises.0.restSeconds');
  });
});

describe('applyNestedFieldErrors', () => {
  it('leva o erro aninhado da API (PascalCase) ao campo do formulário', () => {
    const setError = jest.fn();
    const resolve = jest.fn((path: string) => path);

    const applied = applyNestedFieldErrors(
      validationError({
        'Exercises[0].PlannedSets[1].TargetRepsMax': [
          'O número de repetições máximas deve ser maior que o de repetições mínimas.',
        ],
      }),
      resolve,
      setError,
    );

    expect(applied).toBe(true);
    expect(resolve).toHaveBeenCalledWith('exercises.0.plannedSets.1.targetRepsMax');
    expect(setError).toHaveBeenCalledWith(
      'exercises.0.plannedSets.1.targetRepsMax',
      {
        type: 'server',
        message: 'O número de repetições máximas deve ser maior que o de repetições mínimas.',
      },
      { shouldFocus: true },
    );
  });

  it('foca só o primeiro campo e ignora o que o formulário não conhece', () => {
    const setError = jest.fn();

    const applied = applyNestedFieldErrors(
      validationError({
        Name: ['Informe o nome do treino.'],
        'Exercises[0].RestSeconds': ['O tempo de descanso deve ser maior que 0.'],
        Outro: ['Sem campo'],
      }),
      (path) => (path === 'outro' ? null : path),
      setError,
    );

    expect(applied).toBe(true);
    expect(setError).toHaveBeenCalledTimes(2);
    expect(setError.mock.calls[0]?.[2]).toEqual({ shouldFocus: true });
    expect(setError.mock.calls[1]?.[0]).toBe('exercises.0.restSeconds');
    expect(setError.mock.calls[1]?.[2]).toEqual({ shouldFocus: false });
  });

  it('sem erro de campo conhecido, devolve false para a tela usar a faixa', () => {
    const setError = jest.fn();
    expect(applyNestedFieldErrors(new Error('rede'), (path) => path, setError)).toBe(false);
    expect(applyNestedFieldErrors(validationError({ X: ['y'] }), () => null, setError)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});

describe('applyFieldErrors', () => {
  it('continua atendendo os formulários de campos fixos', () => {
    const setError = jest.fn();
    expect(
      applyFieldErrors(validationError({ Name: ['Obrigatório'] }), ['name'] as const, setError),
    ).toBe(true);
    expect(setError).toHaveBeenCalledWith(
      'name',
      { type: 'server', message: 'Obrigatório' },
      { shouldFocus: true },
    );
  });
});
