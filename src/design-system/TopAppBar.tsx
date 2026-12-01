/**
 * Top app bar: title, optional back action, trailing icon actions.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {IconButton, IconButtonProps} from './IconButton';
import {Text} from './Text';
import {useTheme} from './theme';

export interface TopAppBarAction extends Pick<IconButtonProps, 'icon' | 'label' | 'onPress' | 'tone'> {}

export interface TopAppBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backAccessibilityLabel?: string;
  actions?: TopAppBarAction[];
}

export function TopAppBar({title, subtitle, onBack, backAccessibilityLabel = 'Go back', actions}: TopAppBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          paddingTop: insets.top + 8,
          backgroundColor: theme.palette.background,
          borderBottomColor: theme.palette.border,
        },
      ]}>
      <View style={styles.row}>
        {onBack ? <IconButton icon="arrow-back" label={backAccessibilityLabel} onPress={onBack} /> : null}
        <View style={styles.titles}>
          <Text variant="heading" numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" color="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={styles.actions}>
          {actions?.map(action => (
            <IconButton key={action.label} {...action} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  titles: {
    flex: 1,
    marginLeft: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
