/**
 * Card: elevated surface with pressed feedback (for interactive cards).
 */
import React from 'react';
import {Pressable, StyleSheet, View, ViewProps} from 'react-native';
import {useTheme} from './theme';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  /** Pressed cards get subtle feedback; static cards do not. */
  elevation?: 'none' | 'low' | 'medium' | 'high';
  accessibilityLabel?: string;
  children?: React.ReactNode;
}

export function Card({onPress, elevation = 'low', accessibilityLabel, children, style, ...rest}: CardProps) {
  const theme = useTheme();
  const surface = (
    <View
      {...rest}
      style={[
        styles.card,
        {
          backgroundColor: theme.palette.surface,
          borderRadius: theme.radii.lg,
          borderWidth: 1,
          borderColor: theme.palette.border,
        },
        theme.elevation[elevation],
        style,
      ]}>
      {children}
    </View>
  );
  if (!onPress) {
    return surface;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({pressed}) => (pressed ? {opacity: 0.85} : null)}>
      {surface}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
  },
});
