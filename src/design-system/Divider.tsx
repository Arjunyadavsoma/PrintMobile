/**
 * Divider: subtle horizontal rule.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTheme} from './theme';

export function Divider({inset}: {inset?: boolean}) {
  const theme = useTheme();
  return <View style={[styles.divider, {backgroundColor: theme.palette.border}, inset ? {marginLeft: 16} : null]} />;
}

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
  },
});
