/**
 * Progress indicators: inline spinner, blocking overlay and determinate bar.
 */
import React from 'react';
import {ActivityIndicator, Modal, StyleSheet, View} from 'react-native';
import {Text} from './Text';
import {useTheme} from './theme';

export function Spinner({size}: {size?: 'small' | 'large'}) {
  const theme = useTheme();
  return <ActivityIndicator color={theme.palette.brand.primary} size={size ?? 'small'} />;
}

/** Centered spinner for a full screen area while content loads. */
export function PageLoading() {
  return (
    <View style={styles.page} accessibilityLabel="Loading">
      <Spinner size="large" />
    </View>
  );
}

/** Modal overlay for blocking operations (payment verification, uploads). */
export function BlockingProgress({label}: {label: string}) {
  const theme = useTheme();
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => undefined}>
      <View style={[styles.overlay, {backgroundColor: theme.palette.overlay}]}>
        <View style={[styles.card, {backgroundColor: theme.palette.surface, borderRadius: theme.radii.lg}]}>
          <Spinner size="large" />
          <Text variant="body" style={styles.label}>
            {label}
          </Text>
        </View>
      </View>
    </Modal>
  );
}

export function ProgressBar({progress}: {progress: number}) {
  const theme = useTheme();
  const clamped = Math.min(Math.max(progress, 0), 1);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`Progress ${Math.round(clamped * 100)} percent`}
      style={[styles.track, {backgroundColor: theme.palette.brandSoft, borderRadius: theme.radii.pill}]}>
      <View
        style={{
          width: `${clamped * 100}%`,
          height: 6,
          backgroundColor: theme.palette.brand.primary,
          borderRadius: theme.radii.pill,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
    minWidth: 180,
  },
  label: {
    textAlign: 'center',
  },
  track: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
});
