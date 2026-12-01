/**
 * Scrollable tab bar (merchant order queue, order history filters).
 * Selection is controlled by the parent.
 */
import React from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from './theme';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  tabs: TabItem<T>[];
  active: T;
  onSelect: (value: T) => void;
}

export function Tabs<T extends string>({tabs, active, onSelect}: TabsProps<T>) {
  const theme = useTheme();
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}
        accessibilityRole="tablist">
        {tabs.map(tab => {
          const selected = tab.value === active;
          const label = tab.count === undefined ? tab.label : `${tab.label} (${tab.count})`;
          return (
            <Pressable
              key={tab.value}
              onPress={() => onSelect(tab.value)}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{selected}}
              style={({pressed}) => [
                styles.tab,
                {
                  borderRadius: theme.radii.pill,
                  backgroundColor: selected ? theme.palette.brand.primary : theme.palette.surface,
                  borderWidth: 1,
                  borderColor: selected ? theme.palette.brand.primary : theme.palette.border,
                },
                pressed ? {opacity: 0.75} : null,
              ]}>
              <Text
                variant="caption"
                style={{color: selected ? theme.palette.onPrimary : theme.palette.inkSecondary}}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
