import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui';
import { loadGroupLabels, type LoadGroup } from '@/features/sessions/weightTypes';
import { spacing } from '@/theme';

export interface LoadGroupSelectorProps {
  groups: readonly LoadGroup[];
  value: LoadGroup;
  onChange: (group: LoadGroup) => void;
}

/** Kg e lb ou placas: as duas cargas não se comparam, então cada uma tem a própria evolução. */
export function LoadGroupSelector({ groups, value, onChange }: LoadGroupSelectorProps) {
  return (
    <View style={styles.row} accessibilityLabel="Tipo de carga">
      {groups.map((group) => (
        <Chip
          key={group}
          label={loadGroupLabels[group]}
          selected={group === value}
          onPress={() => onChange(group)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
