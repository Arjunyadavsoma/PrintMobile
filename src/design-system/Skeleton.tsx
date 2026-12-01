/**
 * Skeleton loaders for images, titles and text lines; shimmer is kept
 * subtle (opacity pulse) for battery friendliness.
 */
import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View, ViewStyle} from 'react-native';
import {useTheme} from './theme';

export function Skeleton({
  width,
  height,
  radius = 8,
  style,
}: {
  width: number | `${number}%`;
  height: number;
  radius?: number;
  style?: ViewStyle;
}) {
  const theme = useTheme();
  const pulse = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {toValue: 0.9, duration: 800, useNativeDriver: true}),
        Animated.timing(pulse, {toValue: 0.45, duration: 800, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={[{width, height, borderRadius: radius, backgroundColor: theme.palette.border}, {opacity: pulse}, style]}
    />
  );
}

/** Skeleton for a shop card: image block, title line, two info lines. */
export function ShopCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.card, {backgroundColor: theme.palette.surface, borderRadius: theme.radii.lg}]}>
      <Skeleton width={'100%'} height={120} radius={theme.radii.md} />
      <Skeleton width={'70%'} height={16} style={styles.gapTop} />
      <Skeleton width={'45%'} height={12} style={styles.gap} />
    </View>
  );
}

/** Skeleton for a list of generic rows. */
export function ListSkeleton({rows = 4}: {rows?: number}) {
  return (
    <View>
      {Array.from({length: rows}).map((_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={44} height={44} radius={22} />
          <View style={styles.lines}>
            <Skeleton width={'60%'} height={14} />
            <Skeleton width={'40%'} height={12} style={styles.gap} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  lines: {
    flex: 1,
  },
  gap: {
    marginTop: 8,
  },
  gapTop: {
    marginTop: 12,
  },
});
