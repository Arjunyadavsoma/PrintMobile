/**
 * Notifications (Phase 14.8): the SaaS has NO notification HTTP API and no
 * FCM — realtime is socket.io only (server-pushed to the web). This surface
 * states that honestly and offers live order tracking instead; it never
 * fabricates notification history.
 */
import React from 'react';
import {StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Card, Screen, Text, TopAppBar, useTheme} from '../../design-system';

export function NotificationsScreen() {
  const theme = useTheme();
  return (
    <Screen>
      <TopAppBar title="Alerts" />
      <Card style={styles.card}>
        <View style={styles.iconWrap}>
          <MaterialIcons name="notifications-none" size={28} color={theme.palette.inkMuted} />
        </View>
        <Text variant="subheading" align="center">
          Order alerts live on your orders
        </Text>
        <Text variant="caption" color="secondary" align="center" style={styles.body}>
          This platform does not have push notifications yet. Your orders update live on the Orders tab — each order
          refreshes automatically while it is active.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 24,
    padding: 24,
    gap: 12,
  },
  iconWrap: {
    alignSelf: 'center',
  },
  body: {
    marginTop: 4,
  },
});
