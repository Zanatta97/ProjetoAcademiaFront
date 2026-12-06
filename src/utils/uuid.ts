import { randomUUID } from 'expo-crypto';

/** GUID v4 gerado no aparelho. É o `clientId` de treinos e cardios (chave de deduplicação na API). */
export function generateUuid(): string {
  return randomUUID();
}
