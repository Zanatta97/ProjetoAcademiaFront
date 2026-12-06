import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

import { getSetTypeColor, getSetTypeLabel } from '../setTypes';

export interface SetTypeTagProps {
  setType: string;
}

/** Etiqueta do tipo de série na cor semântica dele (aquecimento amarelo, drop vermelho…). */
export function SetTypeTag({ setType }: SetTypeTagProps) {
  const color = getSetTypeColor(setType);

  return (
    <View style={[styles.tag, { borderColor: colors[color] }]}>
      <Text variant="label" color={color}>
        {getSetTypeLabel(setType)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
