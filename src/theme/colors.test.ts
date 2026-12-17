import {
  palettes,
  recordGradient,
  type ColorToken,
  type TextColorToken,
  type ThemeMode,
} from './colors';

const MIN_TEXT_CONTRAST = 4.5;
const MIN_GRAPHIC_CONTRAST = 3;

type Rgb = readonly [number, number, number];

const channel = (color: string, index: number): number =>
  parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);

const alphaOf = (color: string): number => (color.length > 7 ? channel(color, 3) / 255 : 1);

/** Cor final de `color` (que pode ter transparência) desenhada sobre `background` opaco. */
function flatten(color: string, background: string): Rgb {
  const alpha = alphaOf(color);
  const mix = (index: number) =>
    channel(color, index) * alpha + channel(background, index) * (1 - alpha);
  return [mix(0), mix(1), mix(2)];
}

/** Luminância relativa da WCAG 2. */
function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((value) => {
    const ratio = value / 255;
    return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

const modes: ThemeMode[] = ['dark', 'light'];

const surfaces: ColorToken[] = [
  'bg',
  'navBar',
  'card',
  'inset',
  'elevated',
  'field',
  'control',
  'controlPressed',
];
const softHosts: ColorToken[] = ['bg', 'card', 'inset', 'elevated'];

/** Texto de destaque e o fundo suave em que ele aparece (selos, caixas de ícone, estados). */
const accents: [TextColorToken, ColorToken][] = [
  ['primaryText', 'primarySoft'],
  ['amberText', 'amberSoft'],
  ['successText', 'successSoft'],
  ['warmupText', 'warmupSoft'],
  ['failureText', 'failureSoft'],
];

describe('paletas', () => {
  it('a clara tem exatamente as mesmas chaves da escura', () => {
    expect(Object.keys(palettes.light).sort()).toEqual(Object.keys(palettes.dark).sort());
  });

  describe.each(modes)('%s', (mode) => {
    const palette = palettes[mode];

    it('todo valor é #RRGGBB ou #RRGGBBAA', () => {
      for (const value of Object.values(palette)) {
        expect(value).toMatch(/^#[0-9A-F]{6}([0-9A-F]{2})?$/);
      }
    });

    it('texto chega a 4,5:1 em toda superfície', () => {
      const texts: TextColorToken[] = ['textMain', 'textMuted', ...accents.map(([text]) => text)];
      const failures = texts.flatMap((text) =>
        surfaces
          .filter(
            (surface) =>
              contrast(
                flatten(palette[text], palette[surface]),
                flatten(palette[surface], palette[surface]),
              ) < MIN_TEXT_CONTRAST,
          )
          .map((surface) => `${text} em ${surface}`),
      );
      expect(failures).toEqual([]);
    });

    it('texto chega a 4,5:1 sobre os fundos suaves', () => {
      const failures = accents.flatMap(([accent, soft]) =>
        ([accent, 'textMain', 'textMuted'] as TextColorToken[]).flatMap((text) =>
          softHosts
            .filter((host) => {
              const background = flatten(palette[soft], palette[host]);
              return (
                contrast(flatten(palette[text], palette[host]), background) < MIN_TEXT_CONTRAST
              );
            })
            .map((host) => `${text} em ${soft} sobre ${host}`),
        ),
      );
      expect(failures).toEqual([]);
    });

    it('onAccent chega a 4,5:1 no sucesso cheio e no gradiente de recorde', () => {
      for (const fill of [palette.success, ...recordGradient]) {
        expect(contrast(flatten(palette.onAccent, fill), flatten(fill, fill))).toBeGreaterThan(
          MIN_TEXT_CONTRAST,
        );
      }
    });

    it('preenchimento, borda de estado e gráfico chegam a 3:1', () => {
      const fills: ColorToken[] = [
        'primary',
        'amber',
        'success',
        'warmup',
        'failure',
        'chartBarMuted',
      ];
      const failures = fills.flatMap((fill) =>
        (['bg', 'card', 'control'] as ColorToken[])
          .filter(
            (surface) =>
              contrast(
                flatten(palette[fill], palette[surface]),
                flatten(palette[surface], palette[surface]),
              ) < MIN_GRAPHIC_CONTRAST,
          )
          .map((surface) => `${fill} em ${surface}`),
      );
      expect(failures).toEqual([]);
    });
  });
});
