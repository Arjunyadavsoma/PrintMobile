/**
 * Empty, error and offline states — the honest defaults of this app:
 * every screen renders one of these rather than fabricated content.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Button} from './Button';
import {Text} from './Text';
import {useTheme} from './theme';

export interface EmptyStateProps {
  icon?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({icon = 'folder-open', title, message, actionLabel, onAction}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container} accessibilityLabel={`${title}${message ? `. ${message}` : ''}`}>
      <View style={[styles.iconWrap, {backgroundColor: theme.palette.brandFaint, borderRadius: theme.radii.xl}]}>
        <MaterialIcons name={icon} size={32} color={theme.palette.inkMuted} />
      </View>
      <Text variant="heading" align="center" style={styles.title}>
        {title}
      </Text>
      {message ? (
        <Text variant="body" color="secondary" align="center" style={styles.message}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" onPress={onAction} style={styles.action} /> : null}
    </View>
  );
}

export interface ErrorStateProps {
  title?: string;
  /** e.g. the AppError message */
  message: string;
  retryable?: boolean;
  onRetry?: () => void;
}

export function ErrorState({title = 'Something went wrong', message, retryable, onRetry}: ErrorStateProps) {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, {backgroundColor: theme.palette.semantic.dangerSoft, borderRadius: theme.radii.xl}]}>
        <MaterialIcons name="error-outline" size={32} color={theme.palette.semantic.danger} />
      </View>
      <Text variant="heading" align="center" style={styles.title}>
        {title}
      </Text>
      <Text variant="body" color="secondary" align="center" style={styles.message}>
        {message}
      </Text>
      {retryable && onRetry ? (
        <Button label="Try again" variant="secondary" icon="refresh" onPress={onRetry} style={styles.action} />
      ) : null}
    </View>
  );
}

export function OfflineBanner({onRetry}: {onRetry?: () => void}) {
  const theme = useTheme();
  return (
    <View style={[styles.banner, {backgroundColor: theme.palette.semantic.warningSoft}]} accessibilityRole="alert">
      <MaterialIcons name="wifi-off" size={18} color={theme.palette.semantic.warning} />
      <Text variant="caption" style={{color: theme.palette.semantic.warning, flex: 1}}>
        You are offline. Showing the last information available.
      </Text>
      {onRetry ? (
        <Button label="Retry" variant="ghost" onPress={onRetry} block={false} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 32,
  },
  iconWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  message: {
    marginBottom: 16,
  },
  action: {
    minWidth: 160,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
