// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', 'coverage/*', '.expo/*'],
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Paleta importada direto não troca com o modo claro/escuro: a tela lê a cor pelos hooks do tema.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/**', '**/*.test.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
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
