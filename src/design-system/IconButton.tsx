/**
 * Icon button with accessible label and pressed feedback.
 */
import React from 'react';
import {Pressable, StyleSheet, View, ViewStyle, StyleProp, AccessibilityProps} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {useTheme} from './theme';

export interface IconButtonProps extends AccessibilityProps {
  icon: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({icon, label, onPress, disabled, tone = 'default', size = 22, style}: IconButtonProps) {
  const theme = useTheme();
  const color = tone === 'danger' ? theme.palette.semantic.danger : theme.palette.ink;
  return (
    <View style={[styles.container, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{disabled: !!disabled}}
        hitSlop={8}
        style={({pressed}) => [styles.pressable, pressed ? {opacity: 0.6} : null, disabled ? {opacity: 0.4} : null]}>
        <MaterialIcons name={icon} size={size} color={color} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
