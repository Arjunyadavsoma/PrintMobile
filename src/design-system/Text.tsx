/**
 * Typography presets. All display text goes through these variants so
 * hierarchy stays consistent app-wide.
 */
import React from 'react';
import {Text as RNText, TextProps as RNTextProps, StyleProp, TextStyle} from 'react-native';
import {useTheme} from './theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'micro';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: 'primary' | 'secondary' | 'muted' | 'inverse' | 'onBrand';
  weight?: TextStyle['fontWeight'];
  align?: 'left' | 'center' | 'right';
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

export function Text({variant = 'body', color = 'primary', weight, align, style, children, ...rest}: TextProps) {
  const theme = useTheme();
  const colorValue =
    color === 'primary'
      ? theme.palette.ink
      : color === 'secondary'
        ? theme.palette.inkSecondary
        : color === 'muted'
          ? theme.palette.inkMuted
          : color === 'onBrand'
            ? theme.palette.onPrimary
            : theme.palette.surface;
  return (
    <RNText
      {...rest}
      style={[
        theme.typography[variant],
        {color: colorValue},
        weight ? {fontWeight: weight} : null,
        align ? {textAlign: align} : null,
        style,
      ]}>
      {children}
    </RNText>
  );
}
