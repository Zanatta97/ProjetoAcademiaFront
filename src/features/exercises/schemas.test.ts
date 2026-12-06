import { exerciseSchema, type ExerciseFormInput } from '@/features/exercises/schemas';

const valid: ExerciseFormInput = {
  name: 'Supino reto',
  muscleGroup: 'Chest',
  observations: '',
};

function messagesOf(input: ExerciseFormInput) {
  const result = exerciseSchema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('exerciseSchema', () => {
  it('aceita exercício válido; observações vazias vão como null', () => {
    expect(exerciseSchema.parse({ ...valid, name: '  Supino reto ' })).toEqual({
      name: 'Supino reto',
      muscleGroup: 'Chest',
      observations: null,
    });
  });

  it('mantém as observações preenchidas, sem espaços nas pontas', () => {
    expect(exerciseSchema.parse({ ...valid, observations: ' Pegada aberta ' }).observations).toBe(
      'Pegada aberta',
    );
  });

  it('exige nome e grupo muscular', () => {
    expect(messagesOf({ name: '   ', muscleGroup: '', observations: '' })).toEqual({
      name: 'Informe o nome.',
      muscleGroup: 'Escolha o grupo muscular.',
    });
  });

  it('aceita nome com 100 caracteres e recusa com 101', () => {
    expect(exerciseSchema.safeParse({ ...valid, name: 'a'.repeat(100) }).success).toBe(true);
    expect(messagesOf({ ...valid, name: 'a'.repeat(101) })).toEqual({
      name: 'O nome pode ter até 100 caracteres.',
    });
  });

  it('recusa grupo fora do enum', () => {
    expect(messagesOf({ ...valid, muscleGroup: 'Neck' })).toEqual({
      muscleGroup: 'Escolha o grupo muscular.',
    });
  });

  it('aceita observações com 500 caracteres e recusa com 501', () => {
    expect(exerciseSchema.safeParse({ ...valid, observations: 'a'.repeat(500) }).success).toBe(
      true,
    );
    expect(messagesOf({ ...valid, observations: 'a'.repeat(501) })).toEqual({
      observations: 'As observações podem ter até 500 caracteres.',
    });
  });
});
