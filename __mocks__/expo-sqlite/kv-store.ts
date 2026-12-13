/**
 * Dublê do `expo-sqlite/kv-store` nos testes (o Jest usa este arquivo automaticamente): guarda em
 * memória no lugar do SQLite nativo. Todo componente lê o tema, que lê daqui o modo salvo; assim
 * nenhum teste de tela precisa de provider nem de `jest.mock` para isso.
 */
const items = new Map<string, string>();

const Storage = {
  getItemSync: jest.fn((key: string): string | null => items.get(key) ?? null),
  setItemSync: jest.fn((key: string, value: string): void => {
    items.set(key, value);
  }),
  removeItemSync: jest.fn((key: string): boolean => items.delete(key)),
  clearSync: jest.fn((): boolean => {
    items.clear();
    return true;
  }),
};

export default Storage;
