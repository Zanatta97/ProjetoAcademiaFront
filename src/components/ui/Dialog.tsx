import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type Text as NativeText,
} from 'react-native';
import {
  CircleAlert,
  CircleQuestionMark,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { IconBox } from '@/components/ui/IconBox';
import { Text } from '@/components/ui/Text';
import { radius, spacing, useThemedStyles, type Palette, type Tone } from '@/theme';

export interface DialogProps {
  title: string;
  message?: string;
  /** Padrão: alerta no aviso, pergunta na confirmação, triângulo na ação destrutiva. */
  icon?: LucideIcon;
  confirmLabel: string;
  /** Sem ele, é um aviso: um botão só, e o toque fora não fecha. */
  cancelLabel?: string;
  destructive?: boolean;
  /** Entrada com um esmaecer curto. Desligue com "reduzir movimento". */
  animated?: boolean;
  onConfirm: () => void;
  /** Cancelar, toque fora (só na confirmação) e botão voltar do Android. */
  onCancel: () => void;
  /** Muda quando o conteúdo passa a ser de outro popup: refaz a entrada e a leitura do título. */
  dialogKey?: number;
}

const ENTRANCE_MS = 160;
const MAX_WIDTH = 400;

/** De 0 a 1 ao montar. */
function useEntrance(animated: boolean): Animated.Value {
  const [progress] = useState(() => new Animated.Value(animated ? 0 : 1));

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: animated ? ENTRANCE_MS : 0,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animated, progress]);

  return progress;
}

/**
 * Popup de confirmação ou aviso, sobre a tela toda. A tela não usa este componente direto: chame
 * `dialog.confirm` ou `dialog.alert` (`@/lib/dialog/dialog`).
 */
export function Dialog({ dialogKey, animated = true, ...content }: DialogProps) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const scrimOpacity = useEntrance(animated);
  const [shown, setShown] = useState(false);
  const { cancelLabel, onCancel } = content;

  // Como no diálogo nativo, o teclado sai: o campo em edição fica atrás do popup.
  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  return (
    // As barras translúcidas levam o véu até a borda da tela; a área segura volta no `padding`.
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onCancel}
      onShow={() => setShown(true)}
      testID="dialog"
    >
      <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]}>
        {/* Irmão do card, não pai: o toque dentro do card nunca chega aqui. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={cancelLabel ? onCancel : undefined}
          accessible={false}
          importantForAccessibility="no"
          testID="dialog-scrim"
        />
      </Animated.View>
      <View
        pointerEvents="box-none"
        style={[
          styles.container,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: insets.bottom + spacing.xl,
            paddingLeft: insets.left + spacing.xl,
            paddingRight: insets.right + spacing.xl,
          },
        ]}
      >
        <DialogCard key={dialogKey} shown={shown} animated={animated} {...content} />
      </View>
    </Modal>
  );
}

interface DialogCardProps extends Omit<DialogProps, 'dialogKey' | 'animated'> {
  animated: boolean;
  /** A janela do popup já está na tela: antes disso o leitor de tela ignora o foco. */
  shown: boolean;
}

function DialogCard({
  title,
  message,
  icon,
  confirmLabel,
  cancelLabel,
  destructive = false,
  animated,
  shown,
  onConfirm,
  onCancel,
}: DialogCardProps) {
  const styles = useThemedStyles(createStyles);
  const titleRef = useRef<ComponentRef<typeof NativeText>>(null);
  const progress = useEntrance(animated);
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

  useEffect(() => {
    if (shown && titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    }
  }, [shown]);

  const tone: Tone = destructive ? 'failure' : cancelLabel ? 'primary' : 'muted';
  const defaultIcon = destructive ? TriangleAlert : cancelLabel ? CircleQuestionMark : CircleAlert;

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[styles.card, { opacity: progress, transform: [{ scale }] }]}
    >
      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} bounces={false}>
        <IconBox icon={icon ?? defaultIcon} tone={tone} />
        <View style={styles.texts}>
          <Text ref={titleRef} variant="heading" accessibilityRole="header">
            {title}
          </Text>
          {message ? <Text color="textMuted">{message}</Text> : null}
        </View>
      </ScrollView>
      <View style={styles.actions}>
        {cancelLabel ? (
          <Button
            label={cancelLabel}
            variant="secondary"
            labelLines={ACTION_LABEL_LINES}
            onPress={onCancel}
            style={styles.action}
          />
        ) : null}
        <Button
          label={confirmLabel}
          variant={destructive ? 'danger' : 'primary'}
          labelLines={ACTION_LABEL_LINES}
          onPress={onConfirm}
          style={styles.action}
        />
      </View>
    </Animated.View>
  );
}

/** Com fonte grande, o rótulo quebra em vez de ser cortado: é ele que diz o que vai acontecer. */
const ACTION_LABEL_LINES = 3;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.scrim,
    },
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    card: {
      width: '100%',
      maxWidth: MAX_WIDTH,
      // Cresce com o conteúdo até a área segura; daí em diante o corpo rola.
      flexShrink: 1,
      padding: spacing.xl,
      gap: spacing.xl,
      borderRadius: radius.lg,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
      backgroundColor: colors.elevated,
    },
    // Só o texto encolhe e rola: os botões ficam sempre à vista.
    body: {
      flexGrow: 0,
      flexShrink: 1,
    },
    bodyContent: {
      gap: spacing.lg,
    },
    texts: {
      gap: spacing.sm,
    },
    // Lado a lado quando os rótulos cabem; senão a linha quebra e cada botão ocupa a largura toda.
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.md,
    },
    action: {
      flexGrow: 1,
      minWidth: '40%',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
  });
