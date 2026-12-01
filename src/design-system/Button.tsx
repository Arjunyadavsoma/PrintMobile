/**
 * Buttons: primary, secondary (outline), destructive and ghost variants,
 * with loading and disabled states. Touch targets meet the 44dp minimum.
 */
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  ViewStyle,
  StyleProp,
  AccessibilityProps,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text} from './Text';
import {useTheme} from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost';

export interface ButtonProps extends AccessibilityProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
  /** Stretch to full width (default) or hug content. */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({label, onPress, variant = 'primary', disabled, loading, icon, block = true, style}: ButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || loading;
  const contentColor = () => {
    if (variant === 'primary') {
      return theme.palette.onPrimary;
    }
    if (variant === 'destructive') {
      return theme.palette.semantic.danger;
    }
    return theme.palette.brand.primary;
  };
  const backgroundColor = () => {
    if (variant === 'primary') {
      return theme.palette.brand.primary;
    }
    return 'transparent';
  };
  const borderColor = () => {
    if (variant === 'secondary') {
      return theme.palette.borderStrong;
    }
    if (variant === 'destructive') {
      return theme.palette.semantic.danger;
    }
    return 'transparent';
  };
  return (
    <View style={[styles.container, block ? styles.block : null, style]}>
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{disabled: !!isDisabled, busy: !!loading}}
        style={({pressed}) => [
          styles.pressable,
          {backgroundColor: backgroundColor(), borderColor: borderColor(), borderRadius: theme.radii.md},
          variant === 'primary' && pressed ? {backgroundColor: theme.palette.brand.primaryPressed} : null,
          variant !== 'primary' && pressed ? {opacity: 0.7} : null,
          isDisabled ? styles.disabled : null,
        ]}>
        {loading ? (
          <ActivityIndicator color={contentColor()} size="small" />
        ) : (
          <View style={styles.row}>
            {icon ? <MaterialIcons name={icon} size={18} color={contentColor()} /> : null}
            <Text
              variant="subheading"
              color={variant === 'primary' ? 'onBrand' : 'primary'}
              style={variant === 'destructive' ? {color: theme.palette.semantic.danger} : null}>
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
  },
  block: {
    alignSelf: 'stretch',
  },
  pressable: {
    minHeight: 48,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  disabled: {
    opacity: 0.45,
  },
});
