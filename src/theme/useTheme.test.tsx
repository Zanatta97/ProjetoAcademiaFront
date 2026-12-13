import { StyleSheet, Text, View } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';

import { palettes, type Palette } from './colors';
import { useThemeStore } from './themeStore';
import { useColors, useThemedStyles } from './useTheme';

const createStyles = jest.fn((colors: Palette) =>
  StyleSheet.create({ box: { backgroundColor: colors.card } }),
);

function Probe({ testID }: { testID: string }) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);

  return (
    <View testID={testID} style={styles.box}>
      <Text>{colors.bg}</Text>
    </View>
  );
}

describe('useTheme', () => {
  it('troca cor e estilo na hora e monta cada estilo uma vez por modo', async () => {
    await render(
      <>
        <Probe testID="a" />
        <Probe testID="b" />
      </>,
    );
    expect(screen.getByTestId('a')).toHaveStyle({ backgroundColor: palettes.dark.card });
    expect(screen.getAllByText(palettes.dark.bg)).toHaveLength(2);

    await act(async () => useThemeStore.getState().setMode('light'));
    expect(screen.getByTestId('a')).toHaveStyle({ backgroundColor: palettes.light.card });
    expect(screen.getByTestId('b')).toHaveStyle({ backgroundColor: palettes.light.card });
    expect(screen.getAllByText(palettes.light.bg)).toHaveLength(2);

    await act(async () => useThemeStore.getState().setMode('dark'));
    expect(screen.getByTestId('b')).toHaveStyle({ backgroundColor: palettes.dark.card });
    expect(createStyles).toHaveBeenCalledTimes(2);
  });
});
