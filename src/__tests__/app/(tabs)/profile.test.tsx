/**
 * Teste da aba Perfil. Fica fora de `src/app` porque o Expo Router trata todo arquivo daquela pasta
 * como rota.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import ProfileScreen from '@/app/(tabs)/profile';
import type { UserProfileBmiResponse, UserProfileResponse } from '@/features/profile/types';
import type { WeightEntryResponse } from '@/features/weight/types';
import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { useThemeStore } from '@/theme';
import { palettes } from '@/theme/colors';

const mockMutateAsync = jest.fn<Promise<UserProfileResponse>, [unknown]>();
const mockRefetch = jest.fn();
const mockPush = jest.fn();
const mockSignOut = jest.fn<Promise<void>, []>();

const savedProfile: UserProfileResponse = {
  userId: 'u1',
  name: 'Ana Souza',
  heightCm: 180,
  weeklyCardioGoalMinutes: 150,
  defaultRestTimeSeconds: 90,
  timeZone: 'America/Sao_Paulo',
};

const bmi: UserProfileBmiResponse = {
  lastWeightDate: '2026-12-04',
  lastWeightKg: 82.5,
  bmi: 25.46,
};

const latestEntry: WeightEntryResponse = {
  id: 1,
  userId: 'u1',
  entryDate: '2026-12-04',
  weight: 82.5,
};

/** O que a API devolve antes do primeiro `PUT`: os padrões do domínio, sem altura. */
const defaultProfile: UserProfileResponse = {
  userId: 'u1',
  name: null,
  heightCm: null,
  weeklyCardioGoalMinutes: 0,
  defaultRestTimeSeconds: 90,
  timeZone: 'America/Sao_Paulo',
};

interface QueryState {
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  isFetching: boolean;
  isRefetching: boolean;
  error: unknown;
  data: unknown;
  dataUpdatedAt: number;
  refetch: jest.Mock;
}

const loaded = (data: unknown, fromCache = false): QueryState => ({
  isPending: false,
  isError: false,
  isSuccess: true,
  isFetching: false,
  isRefetching: false,
  error: null,
  data: { data, fromCache, updatedAt: '2026-12-05T10:00:00.000Z' },
  dataUpdatedAt: 1,
  refetch: mockRefetch,
});

let mockProfileState: QueryState;
let mockBmiState: QueryState;
let mockWeightState: QueryState;

// A tela importa `getOfflineNotice` do `cachedQuery`, que puxa o banco local (nativo).
jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));

jest.mock('@/features/profile/queries', () => ({
  useProfileQuery: () => mockProfileState,
  useBmiQuery: () => mockBmiState,
  useUpdateProfileMutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

jest.mock('@/features/weight/queries', () => ({
  useWeightEntriesQuery: () => mockWeightState,
}));

jest.mock('@/lib/auth/authStore', () => ({
  useAuthStore: (selector: (state: { email: string; signOut: () => Promise<void> }) => unknown) =>
    selector({ email: 'ana@exemplo.com', signOut: mockSignOut }),
}));

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

function weightPages(items: WeightEntryResponse[], fromCache = false) {
  return {
    ...loaded(null),
    data: {
      pages: [
        {
          data: { items, page: 1, pageSize: 20, totalCount: items.length, totalPages: 1 },
          fromCache,
          updatedAt: '2026-12-05T10:00:00.000Z',
        },
      ],
      pageParams: [1],
    },
  };
}

beforeEach(() => {
  useThemeStore.getState().setMode('dark');
  mockMutateAsync.mockReset().mockResolvedValue(savedProfile);
  mockRefetch.mockReset();
  mockPush.mockReset();
  mockSignOut.mockReset().mockResolvedValue(undefined);
  mockProfileState = loaded(savedProfile);
  mockBmiState = loaded(bmi);
  mockWeightState = weightPages([latestEntry]);
});

describe('ProfileScreen', () => {
  it('preenche o formulário com o perfil e mostra peso, IMC e faixa', async () => {
    await render(<ProfileScreen />);

    expect(screen.getByText('ana@exemplo.com')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nome')).toHaveDisplayValue('Ana Souza');
    expect(screen.getByLabelText('Altura (cm)')).toHaveDisplayValue('180');
    expect(screen.getByLabelText('Descanso padrão (segundos)')).toHaveDisplayValue('90');
    expect(screen.getByText('Equivale a 01:30 (mm:ss).')).toBeOnTheScreen();
    expect(screen.getByLabelText('Meta semanal de cardio (min)')).toHaveDisplayValue('150');
    expect(screen.getByLabelText('Fuso horário')).toHaveDisplayValue('America/Sao_Paulo');

    expect(screen.getByText('82,5 kg')).toBeOnTheScreen();
    expect(screen.getByText('em 04/12/2026')).toBeOnTheScreen();
    expect(screen.getByText('25,5')).toBeOnTheScreen();
    expect(screen.getByText('Sobrepeso')).toBeOnTheScreen();
  });

  it('salva chamando a mutação com os valores convertidos', async () => {
    await render(<ProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Altura (cm)'), '175');
    await fireEvent.changeText(screen.getByLabelText('Descanso padrão (segundos)'), '120');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockMutateAsync).toHaveBeenCalledWith({
      // O PUT substitui o perfil: o nome atual vai junto mesmo sem ter mudado.
      name: 'Ana Souza',
      heightCm: 175,
      defaultRestTimeSeconds: 120,
      weeklyCardioGoalMinutes: 150,
      timeZone: 'America/Sao_Paulo',
    });
    expect(await screen.findByText('Alterações salvas.')).toBeOnTheScreen();
  });

  it('valida antes de salvar e não chama a API', async () => {
    await render(<ProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Altura (cm)'), '30');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Informe a altura em cm, entre 50 e 300.')).toBeOnTheScreen();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('leva o erro de campo da API para o formulário', async () => {
    mockMutateAsync.mockRejectedValueOnce(
      new ApiError(400, { status: 400, errors: { TimeZone: ['Fuso horário inválido.'] } }),
    );
    await render(<ProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Meta semanal de cardio (min)'), '90');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Fuso horário inválido.')).toBeOnTheScreen();
  });

  it('perfil nunca salvo: mostra os padrões que a API devolve e salva ao alterar', async () => {
    mockProfileState = loaded(defaultProfile);
    // Sem altura o IMC nem é consultado.
    mockBmiState = { ...loaded(null), isPending: true, isSuccess: false, data: undefined };
    mockWeightState = weightPages([]);
    await render(<ProfileScreen />);

    expect(screen.getByLabelText('Nome')).toHaveDisplayValue('');
    expect(screen.getByLabelText('Altura (cm)')).toHaveDisplayValue('');
    expect(screen.getByLabelText('Descanso padrão (segundos)')).toHaveDisplayValue('90');
    expect(screen.getByLabelText('Meta semanal de cardio (min)')).toHaveDisplayValue('0');
    expect(screen.getByLabelText('Fuso horário')).toHaveDisplayValue('America/Sao_Paulo');
    expect(screen.getByText('Informe a altura')).toBeOnTheScreen();
    expect(screen.getByText('Nenhum registro')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Altura (cm)'), '175');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockMutateAsync).toHaveBeenCalledWith({
      name: null,
      heightCm: 175,
      defaultRestTimeSeconds: 90,
      weeklyCardioGoalMinutes: 0,
      timeZone: 'America/Sao_Paulo',
    });
  });

  it('salva o nome sem os espaços das pontas; vazio vai como null', async () => {
    await render(<ProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Nome'), '  Ana Paula  ');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockMutateAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ name: 'Ana Paula' }),
    );

    await fireEvent.changeText(screen.getByLabelText('Nome'), '   ');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockMutateAsync).toHaveBeenLastCalledWith(expect.objectContaining({ name: null }));
  });

  it('API que ainda não devolve o nome: campo vazio e o envio vai com null', async () => {
    const { name: _name, ...withoutName } = savedProfile;
    mockProfileState = loaded(withoutName);
    await render(<ProfileScreen />);

    expect(screen.getByLabelText('Nome')).toHaveDisplayValue('');

    await fireEvent.changeText(screen.getByLabelText('Altura (cm)'), '175');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(mockMutateAsync).toHaveBeenCalledWith(expect.objectContaining({ name: null }));
  });

  it('com perfil sem alteração, o botão Salvar fica desabilitado', async () => {
    await render(<ProfileScreen />);

    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('sem o IMC da API, calcula pelo peso mais recente e pela altura', async () => {
    mockBmiState = {
      ...loaded(null),
      isError: true,
      isSuccess: false,
      data: undefined,
      error: new NetworkError('offline'),
    };
    await render(<ProfileScreen />);

    expect(screen.getByText('25,5')).toBeOnTheScreen();
    expect(screen.getByText('Sobrepeso')).toBeOnTheScreen();
  });

  it('mostra a faixa offline quando o perfil veio do cache', async () => {
    mockProfileState = loaded(savedProfile, true);
    await render(<ProfileScreen />);

    expect(screen.getByText('Sem conexão — exibindo os últimos dados')).toBeOnTheScreen();
  });

  it('erro sem dado mostra a mensagem e "Tentar de novo"', async () => {
    mockProfileState = {
      ...loaded(null),
      isError: true,
      isSuccess: false,
      data: undefined,
      error: new ApiError(500, { status: 500 }),
    };
    await render(<ProfileScreen />);

    expect(
      screen.getByText('O servidor encontrou um problema. Tente de novo em instantes.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(mockRefetch).toHaveBeenCalled();
    // A preferência é do aparelho: continua disponível sem o perfil.
    expect(screen.getByRole('switch', { name: 'Modo claro' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeOnTheScreen();
  });

  it('o link leva ao histórico de peso', async () => {
    await render(<ProfileScreen />);

    await fireEvent.press(screen.getByRole('link', { name: 'Histórico de peso' }));

    expect(mockPush).toHaveBeenCalledWith('/weight');
  });

  it('o modo claro começa desligado e troca o tema na hora, sem habilitar o Salvar', async () => {
    await render(<ProfileScreen />);
    const title = () => screen.getByRole('header', { name: 'Perfil' });
    const lightMode = () => screen.getByRole('switch', { name: 'Modo claro' });

    expect(screen.getByRole('header', { name: 'Aparência' })).toBeOnTheScreen();
    expect(lightMode()).not.toBeChecked();
    expect(title()).toHaveStyle({ color: palettes.dark.textMain });

    await fireEvent(lightMode(), 'valueChange', true);

    expect(useThemeStore.getState().mode).toBe('light');
    expect(lightMode()).toBeChecked();
    expect(title()).toHaveStyle({ color: palettes.light.textMain });
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
    expect(mockMutateAsync).not.toHaveBeenCalled();

    await fireEvent(lightMode(), 'valueChange', false);
    expect(useThemeStore.getState().mode).toBe('dark');
  });

  it('trocar o modo não perde o que foi digitado no formulário', async () => {
    await render(<ProfileScreen />);

    await fireEvent.changeText(screen.getByLabelText('Altura (cm)'), '175');
    await fireEvent(screen.getByRole('switch', { name: 'Modo claro' }), 'valueChange', true);

    expect(screen.getByLabelText('Altura (cm)')).toHaveDisplayValue('175');
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  });

  it('Sair encerra a sessão', async () => {
    await render(<ProfileScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));

    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
