/**
 * Printer management (C6): connected devices with connection state, last
 * seen, capabilities, and the pairing flow. Read-only device status plus
 * token pairing — no remote commands (the brief forbids inventing them).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  BottomSheet,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  ListSkeleton,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {devicesApi, Device, PairingToken} from '../../services/api/devices';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPrinters'>;

const CONNECTION_LABELS = {online: 'Online', offline: 'Offline', connecting: 'Connecting', unknown: 'Unknown'} as const;
const CONNECTION_TONES = {online: 'success', offline: 'neutral', connecting: 'warning', unknown: 'neutral'} as const;

export function MerchantPrintersScreen({navigation}: Props) {
  const theme = useTheme();
  const [devices, setDevices] = useState<Device[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pairing, setPairing] = useState<PairingToken | null>(null);
  const [pairingBusy, setPairingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = await devicesApi.listDevices(services.api);
      setDevices(result);
      setPhase('ready');
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startPairing = async () => {
    setPairingBusy(true);
    try {
      const services = getServices();
      const token = await devicesApi.createPairingToken(services.api);
      setPairing(token);
    } catch (e) {
      setError(toAppError(e).message);
    } finally {
      setPairingBusy(false);
    }
  };

  return (
    <Screen>
      <TopAppBar title="Printers & devices" onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        PrintEXE devices connected to this shop. The app shows status only — printing is controlled by the shop's
        PrintEXE companion.
      </Text>
      <Button label="Pair a new device" icon="add" onPress={startPairing} loading={pairingBusy} />
      <FlatList
        data={devices}
        keyExtractor={device => device.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          phase === 'loading' ? (
            <View style={styles.skeletonWrap}>
              <ListSkeleton rows={3} />
            </View>
          ) : phase === 'error' ? (
            <ErrorState message={error ?? 'Could not load devices.'} retryable onRetry={load} />
          ) : (
            <EmptyState
              icon="print"
              title="No devices paired yet"
              message='Pair PrintEXE on your Windows PC to receive print jobs from this shop.'
            />
          )
        }
        renderItem={({item}) => (
          <Card style={styles.deviceCard}>
            <View style={styles.deviceRow}>
              <MaterialIcons
                name="print"
                size={24}
                color={item.connectionState === 'online' ? theme.palette.semantic.success : theme.palette.inkMuted}
              />
              <View style={styles.deviceText}>
                <Text variant="subheading" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.printerName ?? 'Printer not reported'}
                  {item.lastSeenAt ? ` · last seen ${item.lastSeenAt}` : ' · never connected'}
                </Text>
              </View>
              <StatusBadge
                label={CONNECTION_LABELS[item.connectionState]}
                tone={CONNECTION_TONES[item.connectionState]}
              />
            </View>
            {item.capabilities.length > 0 ? (
              <View style={styles.capRow}>
                {item.capabilities.map(capability => (
                  <View key={capability} style={[styles.cap, {backgroundColor: theme.palette.brandFaint}]}>
                    <Text variant="micro" color="secondary">
                      {capability}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
            <Divider />
            <Button
              label="Print jobs"
              variant="secondary"
              icon="receipt-long"
              onPress={() => navigation.navigate('MerchantPrintQueue', {deviceId: item.id})}
              style={styles.jobsButton}
            />
          </Card>
        )}
      />
      <BottomSheet visible={pairing !== null} title="Pair PrintEXE" onClose={() => setPairing(null)}>
        <Text variant="body" color="secondary" style={styles.pairIntro}>
          Enter this one-time token in the PrintEXE companion on the shop's Windows PC:
        </Text>
        <Card elevation="none" style={styles.pairTokenCard}>
          <Text variant="title" align="center" selectable>
            {pairing?.token ?? ''}
          </Text>
        </Card>
        <Text variant="caption" color="muted" align="center">
          {pairing?.expiresAt ? `Valid until ${pairing.expiresAt}` : 'Short-lived token'} — generate a new one if it
          expires. The token is shown once here and is not stored by the app.
        </Text>
        <Button label="Done" onPress={() => setPairing(null)} style={styles.pairDone} />
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 16,
  },
  list: {
    paddingVertical: 16,
  },
  skeletonWrap: {
    marginTop: 16,
  },
  deviceCard: {
    marginBottom: 12,
  },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deviceText: {
    flex: 1,
  },
  capRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  cap: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  jobsButton: {
    marginTop: 12,
  },
  pairIntro: {
    marginBottom: 12,
  },
  pairTokenCard: {
    marginBottom: 12,
  },
  pairDone: {
    marginTop: 12,
  },
});
