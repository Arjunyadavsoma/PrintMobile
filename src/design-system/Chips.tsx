/**
 * Chips: FilterChip (toggleable filter) and SelectionChip (single-select).
 */
import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text} from './Text';
import {useTheme} from './theme';

export interface FilterChipProps {
  label: string;
  selected: boolean;
  onToggle: () => void;
}

export function FilterChip({label, selected, onToggle}: FilterChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{checked: selected}}
      style={({pressed}) => [
        styles.chip,
        {
          borderRadius: theme.radii.pill,
          borderWidth: 1.5,
          borderColor: selected ? theme.palette.brand.primary : theme.palette.borderStrong,
          backgroundColor: selected ? theme.palette.brandSoft : theme.palette.surface,
        },
        pressed ? {opacity: 0.75} : null,
      ]}>
      <Text variant="caption" style={{color: selected ? theme.palette.brand.primary : theme.palette.inkSecondary}}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface SelectionChipProps<T extends string> {
  label: string;
  value: T;
  selected: boolean;
  onSelect: (value: T) => void;
  icon?: string;
}

export function SelectionChip<T extends string>({label, value, selected, onSelect, icon}: SelectionChipProps<T>) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => onSelect(value)}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{selected}}
      style={({pressed}) => [
        styles.chip,
        styles.selectionChip,
        {
          borderRadius: theme.radii.md,
          borderWidth: 1.5,
          borderColor: selected ? theme.palette.brand.primary : theme.palette.borderStrong,
          backgroundColor: selected ? theme.palette.brandSoft : theme.palette.surface,
        },
        pressed ? {opacity: 0.75} : null,
      ]}>
      {icon ? (
        <MaterialIcons
          name={icon}
          size={18}
          color={selected ? theme.palette.brand.primary : theme.palette.inkMuted}
        />
      ) : null}
      <Text
        variant="body"
        weight={selected ? '600' : '400'}
        style={{color: selected ? theme.palette.brand.primary : theme.palette.ink}}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectionChip: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    minHeight: 44,
  },
});
