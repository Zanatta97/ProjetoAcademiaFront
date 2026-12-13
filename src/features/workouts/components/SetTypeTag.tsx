import { Badge } from '@/components/ui';

import { getSetTypeLabel, getSetTypeTone } from '../setTypes';

export interface SetTypeTagProps {
  setType: string;
}

/** Etiqueta do tipo de série no tom dele (aquecimento amarelo, drop vermelho, trabalho neutro…). */
export function SetTypeTag({ setType }: SetTypeTagProps) {
  return <Badge label={getSetTypeLabel(setType)} tone={getSetTypeTone(setType)} />;
}
