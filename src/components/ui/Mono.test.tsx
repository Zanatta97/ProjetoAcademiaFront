import { render, screen } from '@testing-library/react-native';

import { Mono } from '@/components/ui/Mono';
import { fontFamily } from '@/theme';
import { palettes } from '@/theme/colors';

const colors = palettes.dark;

describe('Mono', () => {
  it('renderiza o número com dígitos tabulares em JetBrains Mono', async () => {
    await render(<Mono>82,5</Mono>);

    expect(screen.getByText('82,5')).toHaveStyle({
      fontVariant: ['tabular-nums'],
      fontFamily: fontFamily.mono,
      color: colors.textMain,
    });
  });

  it('aplica a variante e o token de cor', async () => {
    await render(
      <Mono variant="large" color="amberText">
        01:30
      </Mono>,
    );

    expect(screen.getByText('01:30')).toHaveStyle({
      fontFamily: fontFamily.monoBold,
      color: colors.amberText,
    });
  });
});
