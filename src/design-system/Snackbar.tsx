/**
 * Snackbar: transient messages at the bottom of the screen.
 * Exposed through SnackbarProvider + useSnackbar.
 */
import React, {createContext, useCallback, useContext, useMemo, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text} from './Text';
import {useTheme} from './theme';

export type SnackbarTone = 'info' | 'success' | 'error';

export interface SnackbarMessage {
  message: string;
  tone: SnackbarTone;
  durationMs?: number;
}

interface SnackbarContextValue {
  show: (message: string, tone?: SnackbarTone) => void;
}

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

export function SnackbarProvider({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const [current, setCurrent] = useState<SnackbarMessage | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (message: string, tone: SnackbarTone = 'info') => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setCurrent({message, tone});
      Animated.timing(opacity, {toValue: 1, duration: theme.motion.fast, useNativeDriver: true}).start();
      timerRef.current = setTimeout(() => {
        Animated.timing(opacity, {toValue: 0, duration: theme.motion.normal, useNativeDriver: true}).start();
      }, 3200);
    },
    [opacity, theme.motion.fast, theme.motion.normal],
  );

  const value = useMemo(() => ({show}), [show]);

  const toneColor =
    current?.tone === 'error'
      ? theme.palette.semantic.danger
      : current?.tone === 'success'
        ? theme.palette.semantic.success
        : theme.palette.brand.primary;

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      <Animated.View
        pointerEvents="none"
        accessibilityLiveRegion="polite"
        style={[styles.wrap, {opacity}]}>
        {current ? (
          <View style={[styles.snackbar, {backgroundColor: theme.palette.ink, borderRadius: theme.radii.md}]}>
            <MaterialIcons name={current.tone === 'error' ? 'error-outline' : 'info'} size={18} color={toneColor} />
            <Text variant="caption" color="inverse" style={styles.message}>
              {current.message}
            </Text>
          </View>
        ) : null}
      </Animated.View>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar(): SnackbarContextValue {
  const ctx = useContext(SnackbarContext);
  if (!ctx) {
    throw new Error('useSnackbar must be used inside <SnackbarProvider>');
  }
  return ctx;
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
  },
  snackbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  message: {
    flex: 1,
  },
});
