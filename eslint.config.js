// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

/** O diálogo do sistema não segue o design do app. */
const nativeAlert = {
  name: 'react-native',
  importNames: ['Alert'],
  message: 'Use `dialog.confirm` ou `dialog.alert` de `@/lib/dialog/dialog`.',
};

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', 'coverage/*', '.expo/*'],
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // O `alert()` global do React Native abre o mesmo diálogo do sistema.
      'no-alert': 'error',
      'no-restricted-imports': ['error', { paths: [nativeAlert] }],
    },
  },
  {
    // Este bloco substitui a regra do anterior nos mesmos arquivos: por isso repete o `nativeAlert`.
    // Paleta importada direto não troca com o modo claro/escuro: a tela lê a cor pelos hooks do tema.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [nativeAlert],
          patterns: [
            {
              group: ['@/theme/*', '!@/theme/fonts', '!@/theme/useSystemTheme', '**/theme/colors'],
              message:
                'Importe de `@/theme` e leia a cor com useColors, useThemedStyles ou useTheme.',
            },
          ],
        },
      ],
    },
  },
]);
