/**
 * Global connectivity banner: honest offline indication above all
 * navigation, with retry by dismissing to retry the current screen's data
 * via pull-to-refresh on each surface.
 */
import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Text, useTheme} from '../design-system';
import {useConnectivityStore} from '../services/connectivity/connectivityStore';

export function GlobalConnectivity() {
  const theme = useTheme();
  const isOnline = useConnectivityStore(s => s.isOnline);
  const start = useConnectivityStore(s => s.start);
  const stop = useConnectivityStore(s => s.stop);

  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  if (isOnline !== false) {
    return null;
  }
  return (
    <View
      accessibilityRole="alert"
      accessibilityLabel="Device is offline"
      style={[styles.banner, {backgroundColor: theme.palette.semantic.warningSoft}]}>
      <MaterialIcons name="wifi-off" size={16} color={theme.palette.semantic.warning} />
      <Text variant="caption" style={{color: theme.palette.semantic.warning}}>
        Offline — showing the last information available. Actions will resume when the connection returns.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 100,
  },
});
