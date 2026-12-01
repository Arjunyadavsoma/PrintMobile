/**
 * List row for settings/profile screens: icon, label, optional value and
 * chevron; renders a static variant when no onPress is provided.
 */
import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text} from './Text';
import {useTheme} from './theme';

export interface ListRowProps {
  icon?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
  accessibilityHint?: string;
}

export function ListRow({icon, label, value, onPress, danger, accessibilityHint}: ListRowProps) {
  const theme = useTheme();
  const labelColor = danger ? theme.palette.semantic.danger : theme.palette.ink;
  const content = (
    <View style={styles.row}>
      {icon ? <MaterialIcons name={icon} size={22} color={danger ? theme.palette.semantic.danger : theme.palette.inkSecondary} /> : null}
      <Text variant="body" style={{color: labelColor, flex: 1}}>
        {label}
      </Text>
      {value ? (
        <Text variant="body" color="muted" style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {onPress ? <MaterialIcons name="chevron-right" size={22} color={theme.palette.inkMuted} /> : null}
    </View>
  );
  if (!onPress) {
    return <View style={styles.container}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      style={({pressed}) => [styles.container, pressed ? {opacity: 0.6} : null]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
  },
  value: {
    maxWidth: 140,
  },
});
