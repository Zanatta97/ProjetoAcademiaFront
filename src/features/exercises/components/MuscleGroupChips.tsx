import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { spacing } from '@/theme';

import { MUSCLE_GROUPS, muscleGroupLabels, type MuscleGroup } from '../muscleGroups';

export interface MuscleGroupChipsProps {
  selected: MuscleGroup | null;
  onChange: (group: MuscleGroup | null) => void;
  /** Mostra o chip "Todos" (`null`). Use no filtro; no formulário a escolha é obrigatória. */
  allowAll?: boolean;
  /** `scroll`: uma linha rolável (filtro). `wrap`: quebra em várias linhas (formulário). */
  layout?: 'scroll' | 'wrap';
  disabled?: boolean;
}

/** Grupos musculares como chips de escolha única. */
export function MuscleGroupChips({
  selected,
  onChange,
  allowAll = false,
  layout = 'scroll',
  disabled = false,
}: MuscleGroupChipsProps) {
  const chips = (
    <>
      {allowAll && (
        <Chip
          label="Todos"
          selected={selected === null}
          onPress={() => onChange(null)}
          disabled={disabled}
        />
      )}
      {MUSCLE_GROUPS.map((group) => (
        <Chip
          key={group}
          label={muscleGroupLabels[group]}
          selected={selected === group}
          // No filtro, tocar no grupo já escolhido volta para "Todos".
          onPress={() => onChange(allowAll && selected === group ? null : group)}
          disabled={disabled}
        />
      ))}
    </>
  );

  if (layout === 'wrap') {
    return <View style={styles.wrap}>{chips}</View>;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.sm,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
