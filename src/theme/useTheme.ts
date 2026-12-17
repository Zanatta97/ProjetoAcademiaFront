import { createChartTheme, type ChartTheme } from './charts';
import { palettes, recordGradient, type Palette, type ThemeMode } from './colors';
import { useThemeStore } from './themeStore';

export interface Theme {
  mode: ThemeMode;
  colors: Palette;
  charts: ChartTheme;
  /** Gradiente a 135° (`gradientDirection`), só para conquista. */
  gradients: { record: readonly [string, string] };
}

const createTheme = (mode: ThemeMode): Theme => ({
  mode,
  colors: palettes[mode],
  charts: createChartTheme(palettes[mode]),
  gradients: { record: recordGradient },
});

// Montados uma vez: a referência só muda quando o modo muda.
const themes: Readonly<Record<ThemeMode, Theme>> = {
  dark: createTheme('dark'),
  light: createTheme('light'),
};

/** Tema do modo atual. Quem usa é desenhado de novo na troca; não precisa de provider. */
export function useTheme(): Theme {
  return themes[useThemeStore((state) => state.mode)];
}

/** Paleta do modo atual, para cor passada por prop (ícone, `ActivityIndicator`, cursor). */
export function useColors(): Palette {
  return useTheme().colors;
}

type StylesFactory<T> = (colors: Palette) => T;

/** Estilos prontos de cada função `createStyles`, um por modo. */
const stylesCache = new WeakMap<StylesFactory<unknown>, Partial<Record<ThemeMode, unknown>>>();

function getStyles<T>(createStyles: StylesFactory<T>, theme: Theme): T {
  let byMode = stylesCache.get(createStyles);
  if (!byMode) {
    byMode = {};
    stylesCache.set(createStyles, byMode);
  }
  byMode[theme.mode] ??= createStyles(theme.colors);
  return byMode[theme.mode] as T;
}

/**
 * `StyleSheet` que depende da paleta. `createStyles` é uma função **no módulo**, nunca criada dentro
 * do componente: o cache é pela referência dela, e todas as instâncias dividem o mesmo resultado.
 *
 * ```ts
 * const styles = useThemedStyles(createStyles);
 *
 * const createStyles = (colors: Palette) =>
 *   StyleSheet.create({ card: { backgroundColor: colors.card } });
 * ```
 *
 * Sem cor no estilo, use `StyleSheet.create` direto no módulo.
 */
export function useThemedStyles<T>(createStyles: StylesFactory<T>): T {
  return getStyles(createStyles, useTheme());
}
