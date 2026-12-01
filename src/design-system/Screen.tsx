/**
 * Screen: consistent page scaffold — safe areas, background, optional
 * scroll with pull-to-refresh, keyboard-aware behavior and content cap on
 * large screens.
 */
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTheme} from './theme';

export interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  refresh?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  keyboardShouldAvoid?: boolean;
  padded?: boolean;
  style?: ViewStyle;
}

export function Screen({
  children,
  scroll = true,
  refresh = false,
  refreshing,
  onRefresh,
  keyboardShouldAvoid,
  padded = true,
  style,
}: ScreenProps) {
  const theme = useTheme();
  const body = (
    <View style={[styles.inner, padded ? {padding: theme.layout.screenPadding} : null, style]}>
      {children}
    </View>
  );
  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: theme.palette.background}]} edges={['top']}>
      {keyboardShouldAvoid ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
          {scroll ? (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {body}
            </ScrollView>
          ) : (
            body
          )}
        </KeyboardAvoidingView>
      ) : scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            refresh ? (
              <RefreshControl refreshing={!!refreshing} onRefresh={() => onRefresh?.()} tintColor={theme.palette.brand.primary} />
            ) : undefined
          }>
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  inner: {
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
});
