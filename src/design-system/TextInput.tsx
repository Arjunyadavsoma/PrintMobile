/**
 * Labeled text input with error, hint and focus states.
 */
import React, {useState} from 'react';
import {
  KeyboardTypeOptions,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps as RNTextInputProps,
  View,
} from 'react-native';
import {useTheme} from './theme';

export interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  hint?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: KeyboardTypeOptions;
  style?: RNTextInputProps['style'];
}

export function TextInput({label, error, hint, autoCapitalize = 'none', style, ...rest}: TextInputProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? theme.palette.semantic.danger
    : focused
      ? theme.palette.brand.primary
      : theme.palette.border;
  return (
    <View style={styles.container}>
      {label ? (
        <RNText style={[styles.label, {color: error ? theme.palette.semantic.danger : theme.palette.inkSecondary}]}>
          {label}
        </RNText>
      ) : null}
      <RNTextInput
        {...rest}
        autoCapitalize={autoCapitalize}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholderTextColor={theme.palette.inkMuted}
        accessibilityLabel={label ?? rest.placeholder}
        style={[
          styles.input,
          {
            borderColor,
            color: theme.palette.ink,
            backgroundColor: theme.palette.surface,
            borderRadius: theme.radii.md,
          },
          style,
        ]}
      />
      {error ? (
        <RNText style={[styles.helper, {color: theme.palette.semantic.danger}]} accessibilityRole="alert">
          {error}
        </RNText>
      ) : hint ? (
        <RNText style={[styles.helper, {color: theme.palette.inkMuted}]}>{hint}</RNText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    minHeight: 48,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  helper: {
    fontSize: 12,
    marginTop: 6,
  },
});
