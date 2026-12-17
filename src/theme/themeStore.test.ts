import Storage from 'expo-sqlite/kv-store';

import { THEME_MODE_KEY } from './themeStorage';

type ThemeStoreModule = typeof import('./themeStore');

/** Carrega o módulo do zero, como na abertura do app: o modo é lido na criação da store. */
function openApp() {
  let store: ThemeStoreModule['useThemeStore'] | undefined;
  jest.isolateModules(() => {
    jest.doMock('expo-sqlite/kv-store', () => ({ __esModule: true, default: Storage }));
    store = jest.requireActual<ThemeStoreModule>('./themeStore').useThemeStore;
  });
  if (!store) {
    throw new Error('A store do tema não carregou.');
  }
  return store;
}

beforeEach(() => {
  Storage.clearSync();
});

describe('themeStore', () => {
  it('começa no escuro sem preferência gravada', () => {
    expect(openApp().getState().mode).toBe('dark');
  });

  it('abre no modo gravado, já na primeira leitura', () => {
    Storage.setItemSync(THEME_MODE_KEY, 'light');

    expect(openApp().getState().mode).toBe('light');
  });

  it('a troca vale na hora e continua depois de reabrir o app', () => {
    const store = openApp();

    store.getState().setMode('light');
    expect(store.getState().mode).toBe('light');
    expect(openApp().getState().mode).toBe('light');

    store.getState().setMode('dark');
    expect(openApp().getState().mode).toBe('dark');
  });

  it('valor desconhecido cai no escuro', () => {
    Storage.setItemSync(THEME_MODE_KEY, 'sepia');

    expect(openApp().getState().mode).toBe('dark');
  });

  it('falha de leitura cai no escuro sem quebrar', () => {
    jest.mocked(Storage.getItemSync).mockImplementationOnce(() => {
      throw new Error('banco ilegível');
    });

    expect(openApp().getState().mode).toBe('dark');
  });

  it('falha de gravação não impede a troca', () => {
    jest.mocked(Storage.setItemSync).mockImplementationOnce(() => {
      throw new Error('disco cheio');
    });
    const store = openApp();

    expect(() => store.getState().setMode('light')).not.toThrow();
    expect(store.getState().mode).toBe('light');
  });
});
