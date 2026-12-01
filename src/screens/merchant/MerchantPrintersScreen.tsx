/**
 * Printers & devices (real contract, Phase 14.10):
 * `GET /api/v1/shops/me/devices` + per-device detail (health online|stale|
 * offline|disabled, 90 s rule) + real remote commands (refresh_printers,
 * test_print, diagnostics, pause/resume, cancel/retry job) and the REAL
 * pairing ticket flow (`POST /api/v1/companion/pairing/begin` → 64-hex
 * ticket + printshop://pair deep link, 5-minute single-use).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  BottomSheet,
  Button,
  Card,
  ConfirmationDialog,
  Divider,
  EmptyState,
  ErrorState,
  IconButton,
  ListSkeleton,
  Screen,
  StatusBadge,
  Text,
  TextInput,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {DeviceCommandType} from '../../services/api/saas/types';
import {devicesApi, MerchantDevice, PairingTicket} from '../../services/api/saas/devicesApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantPrinters'>;

const COMMANDS: DeviceCommandType[] = ['refresh_printers', 'test_print', 'diagnostics', 'pause', 'resume'];

export function MerchantPrintersScreen({navigation}: Props) {
  const theme = useTheme();
  const [devices, setDevices] = useState<MerchantDevice[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [pairing, setPairing] = useState<PairingTicket | null>(null);
  const [pairingBusy, setPairingBusy] = useState(false);
  const [commandsFor, setCommandsFor] = useState<MerchantDevice | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<MerchantDevice | null>(null);
  const [renameTarget, setRenameTarget] = useState<MerchantDevice | null>(null);
  const [renameText, setRenameText] = useState('');

  const load = useCallback(async () => {
    try {
      const services = getServices();
      setDevices(await devicesApi.listDevices(services.api));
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
      setPairing(await devicesApi.beginPairing(services.api));
    } catch (e) {
      setError(toAppError(e).message);
    } finally {
      setPairingBusy(false);
    }
  };

  const sendCommand = async (deviceId: string, commandType: DeviceCommandType) => {
    try {
      const services = getServices();
      await devicesApi.sendCommand(services.api, deviceId, {commandType});
    } catch (e) {
      setError(toAppError(e).message);
    }
  };

  const rename = async () => {
    if (!renameTarget || renameText.trim() === '') {
      return;
    }
    try {
      const services = getServices();
      await devicesApi.updateDevice(services.api, renameTarget.id, {name: renameText.trim()});
      setRenameTarget(null);
      await load();
    } catch (e) {
      setError(toAppError(e).message);
    }
  };

  const revoke = async () => {
    if (!revokeTarget) {
      return;
    }
    try {
      const services = getServices();
      await devicesApi.revokeDevice(services.api, revokeTarget.id);
      setRevokeTarget(null);
      await load();
    } catch (e) {
      setError(toAppError(e).message);
    }
  };

  return (
    <Screen>
      <TopAppBar title="Printers & devices" onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        PrintEXE devices on the shop's PCs. Status comes from server heartbeats (offline after 90 s). The app can
        issue supported commands — printing itself is done by PrintEXE.
      </Text>
      <Button label="Pair a new device" icon="add" onPress={startPairing} loading={pairingBusy} />
      {error ? (
        <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error}
          </Text>
        </Card>
      ) : null}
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
              message="Pair PrintEXE on the shop's Windows PC with the ticket below."
            />
          )
        }
        renderItem={({item}) => (
          <Card style={styles.deviceCard}>
            <View style={styles.deviceRow}>
              <MaterialIcons
                name="print"
                size={24}
                color={item.isOnline ? theme.palette.semantic.success : theme.palette.inkMuted}
              />
              <View style={styles.deviceText}>
                <Text variant="subheading" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption" color="muted" numberOfLines={1}>
                  {item.printerName ?? 'Printer not reported'}
                  {item.lastSeenAt ? ` · last seen ${item.lastSeenAt}` : ' · never connected'}
                  {item.version ? ` · v${item.version}` : ''}
                </Text>
              </View>
              <StatusBadge
                label={item.isEnabled ? 'Enabled' : 'Disabled'}
                tone={item.isEnabled ? 'info' : 'neutral'}
              />
              <StatusBadge
                label={item.isOnline ? 'Online' : 'Offline'}
                tone={item.isOnline ? 'success' : 'neutral'}
              />
            </View>
            <Divider />
            <View style={styles.actionRow}>
              <Button label="Commands" variant="secondary" icon="tune" onPress={() => setCommandsFor(item)} block={false} />
              <IconButton icon="edit" label="Rename device" onPress={() => {setRenameTarget(item); setRenameText(item.name);}} />
              <IconButton icon="receipt-long" label="Print jobs" onPress={() => navigation.navigate('MerchantPrintQueue', {deviceId: item.id})} />
              <IconButton icon="delete" label="Revoke device" tone="danger" onPress={() => setRevokeTarget(item)} />
            </View>
          </Card>
        )}
      />
      <BottomSheet visible={pairing !== null} title="Pair PrintEXE" onClose={() => setPairing(null)}>
        <Text variant="body" color="secondary" style={styles.pairIntro}>
          On the shop's Windows PC: install PrintEXE, then click this link (or paste the ticket in its pairing screen).
          The ticket works once and expires in 5 minutes.
        </Text>
        <Card elevation="none" style={styles.pairTokenCard}>
          <Text variant="title" align="center" selectable>
            {pairing?.ticket ?? ''}
          </Text>
          <Text variant="caption" color="muted" align="center" selectable style={styles.pairLink}>
            {pairing?.pairingUrl ?? ''}
          </Text>
        </Card>
        <Text variant="caption" color="muted" align="center">
          Valid until {pairing?.expiresAt ?? ''}. Generate a new ticket if it expires; this one is never stored by the app.
        </Text>
        <Button label="Done" onPress={() => setPairing(null)} style={styles.pairDone} />
      </BottomSheet>
      <BottomSheet visible={commandsFor !== null} title={`Commands — ${commandsFor?.name ?? ''}`} onClose={() => setCommandsFor(null)}>
        <Text variant="caption" color="secondary" style={styles.pairIntro}>
          Commands are executed by PrintEXE on the device; results appear in the device's command history on the web
          dashboard.
        </Text>
        <View style={styles.commandWrap}>
          {COMMANDS.map(command => (
            <Button
              key={command}
              label={command.replace(/_/g, ' ')}
              variant="secondary"
              onPress={() => {
                if (commandsFor) {
                  sendCommand(commandsFor.id, command);
                }
                setCommandsFor(null);
              }}
              style={styles.commandButton}
            />
          ))}
        </View>
      </BottomSheet>
      <BottomSheet visible={renameTarget !== null} title="Rename device" onClose={() => setRenameTarget(null)}>
        <TextInput label="Device name" value={renameText} onChangeText={setRenameText} placeholder="Front desk PC" />
        <Button label="Save" onPress={rename} disabled={renameText.trim() === ''} />
      </BottomSheet>
      <ConfirmationDialog
        visible={revokeTarget !== null}
        title="Revoke this device?"
        message={`${revokeTarget?.name ?? 'This device'} will be removed and its queued jobs requeued. PrintEXE must be re-paired with a new ticket.`}
        confirmLabel="Revoke"
        destructive
        onConfirm={revoke}
        onDismiss={() => setRevokeTarget(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginBottom: 16,
  },
  errorCard: {
    marginTop: 12,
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
    flexWrap: 'wrap',
  },
  deviceText: {
    flex: 1,
    minWidth: 140,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 12,
    flexWrap: 'wrap',
  },
  pairIntro: {
    marginBottom: 12,
  },
  pairTokenCard: {
    marginBottom: 12,
    gap: 8,
  },
  pairLink: {
    marginTop: 4,
  },
  pairDone: {
    marginTop: 12,
  },
  commandWrap: {
    gap: 8,
  },
  commandButton: {
    alignItems: 'flex-start',
  },
});
