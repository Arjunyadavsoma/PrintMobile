/**
 * Status badge — renders semantic tones from the pure status mapping.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from './Text';
import {Tone} from './status';
import {useTheme} from './theme';

export interface StatusBadgeProps {
  label: string;
  tone: Tone;
}

export function StatusBadge({label, tone}: StatusBadgeProps) {
  const theme = useTheme();
  const palette = {
    neutral: {bg: theme.palette.brandFaint, fg: theme.palette.inkSecondary},
    brand: {bg: theme.palette.brandSoft, fg: theme.palette.brand.primary},
    info: {bg: theme.palette.semantic.infoSoft, fg: theme.palette.semantic.info},
    success: {bg: theme.palette.semantic.successSoft, fg: theme.palette.semantic.success},
    warning: {bg: theme.palette.semantic.warningSoft, fg: theme.palette.semantic.warning},
    danger: {bg: theme.palette.semantic.dangerSoft, fg: theme.palette.semantic.danger},
  };
  const colors = palette[tone];
  return (
    <View style={[styles.badge, {backgroundColor: colors.bg, borderRadius: theme.radii.pill}]}>
      <Text variant="micro" style={{color: colors.fg}}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
});
