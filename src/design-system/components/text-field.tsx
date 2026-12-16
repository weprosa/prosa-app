import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { borderWidths, colors, MAX_FONT_SCALE, radii, sizes, spacing, typography } from '../tokens';
import { Appear, StateLayer } from './motion-primitives';
import { Text } from './text';

export type TextFieldProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  /** Pílula sem borda para o composer; o padrão preserva os formulários. */
  variant?: 'default' | 'pill';
  /** Esconde só o rótulo visual; o campo mantém o nome acessível. */
  hideLabel?: boolean;
  /** Mensagem de erro do campo. Diz o problema e como resolver. */
  error?: string;
  ref?: Ref<TextFieldRef>;
  /** Ícone decorativo à esquerda do texto. */
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Ícone decorativo à direita; preserva o espaço reservado ao controle de senha. */
  trailingIcon?: ComponentProps<typeof Ionicons>['name'];
  /** Torna o ícone um botão; sem esta prop, ele continua decorativo. */
  iconAction?: {
    onPress: () => void;
    accessibilityLabel: string;
    disabled?: boolean;
    busy?: boolean;
  };
  /** Botão independente, fora da caixa do campo, à direita. */
  action?: {
    icon: ComponentProps<typeof Ionicons>['name'];
    accessibilityLabel: string;
    onPress: () => void;
    disabled?: boolean;
    busy?: boolean;
  };
};

/** Tipo do `ref` de um TextField (para `.focus()` no campo seguinte). */
export type TextFieldRef = TextInputInstance;

export function TextField({
  label,
  variant = 'default',
  hideLabel = false,
  error,
  icon,
  trailingIcon,
  iconAction,
  action,
  secureTextEntry,
  onFocus,
  onBlur,
  onContentSizeChange,
  ref,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const { fontScale } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const pillMultiline = variant === 'pill' && !!rest.multiline;
  const lineHeight = typography.body.lineHeight * Math.min(fontScale, MAX_FONT_SCALE);
  const verticalPadding = spacing.sm * 2;
  const maxHeight = lineHeight * sizes.composerMaxLines + verticalPadding;
  const inputHeight = Math.max(sizes.field, Math.min(contentHeight, maxHeight));
  const expanded = contentHeight > lineHeight + verticalPadding;
  // Campo de senha ganha o botão de mostrar/ocultar à direita.
  const isPassword = !!secureTextEntry;
  const [revealed, setRevealed] = useState(false);

  const input = (
    <View style={action ? [styles.inputWrap, styles.inputWithAction] : styles.inputWrap}>
      {icon && !iconAction ? (
        <Ionicons
          name={icon}
          size={sizes.fieldIcon}
          color={colors.text}
          style={styles.icon}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : null}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={error}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        placeholderTextColor={variant === 'pill' ? colors.textSecondary : colors.textPlaceholder}
        underlineColorAndroid={colors.transparent}
        selectionColor={colors.primary}
        cursorColor={colors.primary}
        {...rest}
        scrollEnabled={pillMultiline ? true : rest.scrollEnabled}
        onContentSizeChange={(event) => {
          if (pillMultiline) setContentHeight(event.nativeEvent.contentSize.height);
          onContentSizeChange?.(event);
        }}
        secureTextEntry={isPassword && !revealed}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          !!icon && styles.inputWithIcon,
          !!icon && !!iconAction && styles.inputWithIconAction,
          isPassword && styles.inputWithToggle,
          !!trailingIcon && styles.inputWithToggle,
          !!error && styles.inputError,
          variant === 'pill' && styles.inputPill,
          pillMultiline && styles.inputPillMultiline,
          pillMultiline && { height: inputHeight, maxHeight },
          pillMultiline && expanded && styles.inputExpanded,
        ]}
      />
      {variant === 'default' ? (
        <StateLayer visible={focused && !error} style={styles.focusRing} />
      ) : null}
      {trailingIcon && !isPassword ? (
        <View pointerEvents="none" style={styles.toggle}>
          <Ionicons
            name={trailingIcon}
            size={sizes.fieldIcon}
            color={colors.text}
            accessible={false}
            importantForAccessibility="no"
          />
        </View>
      ) : null}
      {icon && iconAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={iconAction.accessibilityLabel}
          accessibilityState={{
            disabled: !!iconAction.disabled || !!iconAction.busy,
            busy: !!iconAction.busy,
          }}
          disabled={iconAction.disabled || iconAction.busy}
          onPress={iconAction.onPress}
          style={({ pressed }) => [styles.iconAction, pressed && styles.iconActionPressed]}
        >
          {iconAction.busy ? (
            <ActivityIndicator size="small" color={colors.textSecondary} />
          ) : (
            <Ionicons
              name={icon}
              size={sizes.fieldIcon}
              color={iconAction.disabled ? colors.textSecondary : colors.text}
              accessible={false}
              importantForAccessibility="no"
            />
          )}
        </Pressable>
      ) : null}
      {isPassword ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Ocultar senha' : 'Mostrar senha'}
          onPress={() => setRevealed((value) => !value)}
          hitSlop={spacing.xxs}
          style={styles.toggle}
        >
          <Ionicons
            name={revealed ? 'eye-off-outline' : 'eye-outline'}
            size={22}
            color={colors.textSecondary}
          />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={styles.container}>
      {!hideLabel ? <Text variant="label">{label}</Text> : null}
      {action ? (
        <View style={styles.actionRow}>
          {input}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel}
            accessibilityState={{
              disabled: !!action.disabled || !!action.busy,
              busy: !!action.busy,
            }}
            disabled={action.disabled || action.busy}
            onPress={action.onPress}
            style={({ pressed }) => [
              styles.action,
              pressed && styles.iconActionPressed,
              action.disabled && styles.actionDisabled,
            ]}
          >
            {action.busy ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons
                name={action.icon}
                size={sizes.fieldIcon}
                color={colors.text}
                accessible={false}
                importantForAccessibility="no"
              />
            )}
          </Pressable>
        </View>
      ) : (
        input
      )}
      {error ? (
        <Appear>
          <Text variant="bodySmall" color="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        </Appear>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  input: {
    minHeight: sizes.field,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.field,
    backgroundColor: colors.background,
    color: colors.text,
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
  },
  inputPill: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: spacing.none,
  },
  inputPillMultiline: {
    lineHeight: typography.body.lineHeight,
    includeFontPadding: false,
    textAlignVertical: 'top',
  },
  inputExpanded: { borderRadius: radii.card },
  inputWrap: { justifyContent: 'center' },
  inputWithAction: { flex: 1, minWidth: 0 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  action: {
    width: sizes.field,
    height: sizes.field,
    minHeight: sizes.touchTarget,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.field,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDisabled: { opacity: 0.45 },
  icon: { position: 'absolute', left: spacing.md, zIndex: 1 },
  // Ícone (20) + respiro (8) depois da margem interna.
  inputWithIcon: { paddingLeft: spacing.md + 28 },
  inputWithIconAction: { paddingLeft: sizes.touchTarget },
  iconAction: {
    position: 'absolute',
    left: 0,
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionPressed: { backgroundColor: colors.backgroundPressed },
  // Botão com alvo de toque de 48, encostado na borda direita do campo.
  toggle: {
    position: 'absolute',
    right: 0,
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWithToggle: { paddingRight: sizes.touchTarget },
  // Contorno de foco sobreposto ao do campo, trocado por opacidade.
  focusRing: {
    ...StyleSheet.absoluteFill,
    borderRadius: radii.field,
    borderWidth: borderWidths.default,
    borderColor: colors.borderFocused,
  },
  inputError: { borderColor: colors.danger },
});
