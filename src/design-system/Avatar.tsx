/**
 * Avatar: image or initials fallback.
 */
import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from './theme';

export interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
}

export function Avatar({name, uri, size = 40}: AvatarProps) {
  const theme = useTheme();
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');
  const borderRadius = size / 2;
  if (uri) {
    return <Image source={{uri}} style={{width: size, height: size, borderRadius}} accessibilityLabel={name} />;
  }
  return (
    <View
      style={[
        styles.fallback,
        {width: size, height: size, borderRadius, backgroundColor: theme.palette.brandSoft},
      ]}>
      <Text variant="subheading" style={{color: theme.palette.brand.primary}}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
