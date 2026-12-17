import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Mono } from '@/components/ui/Mono';
import { radius, tones, useColors, type Tone } from '@/theme';

export type IconBoxSize = 'sm' | 'md' | 'lg';

export interface IconBoxProps {
  /** Padrão: `primary`. Cores de treino (`success`, `amber`…) só em feedback de treino. */
  tone?: Tone;
  /** `sm` 32 (linha de série), `md` 40 (item e card), `lg` 64 (topo de tela). */
  size?: IconBoxSize;
  icon?: LucideIcon;
  /** No lugar do ícone: a posição do exercício ou o rótulo da série. */
  label?: string;
}

const ICON_SIZES: Record<IconBoxSize, number> = { sm: 16, md: 20, lg: 28 };

/** Caixa arredondada de tom suave com um ícone ou número curto. Decorativa: o texto fica ao lado. */
export function IconBox({ tone = 'primary', size = 'md', icon: Icon, label }: IconBoxProps) {
  const colors = useColors();
  const { surface, border, content } = tones[tone];

  return (
    <View
      style={[
        styles.box,
        sizeStyles[size],
        { backgroundColor: colors[surface], borderColor: colors[border] },
      ]}
    >
      {Icon ? (
        <Icon size={ICON_SIZES[size]} color={colors[content]} />
      ) : (
        <Mono variant={size === 'sm' ? 'small' : 'body'} color={content}>
          {label}
        </Mono>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});

const sizeStyles = StyleSheet.create({
  sm: { width: 32, height: 32, borderRadius: radius.sm },
  md: { width: 40, height: 40, borderRadius: radius.md },
  lg: { width: 64, height: 64, borderRadius: radius.lg },
});
