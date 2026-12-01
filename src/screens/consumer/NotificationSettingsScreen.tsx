/**
 * Notification preferences (B12): contract-backed preference toggles.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  PageLoading,
  Screen,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {notificationsApi, NotificationPreferences} from '../../services/api/notifications';
import {useSnackbar} from '../../design-system';

/**
 * Minimal navigation surface: this screen is embedded in both the
 * consumer and merchant stacks, so it depends only on `goBack()`.
 */
export interface NotificationSettingsScreenProps {
  navigation: {goBack: () => void};
}

type Props = NotificationSettingsScreenProps;

export function NotificationSettingsScreen({navigation}: Props) {
  const theme = useTheme();
  const {show: showSnackbar} = useSnackbar();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const prefs = await notificationsApi.getPreferences(services.api);
      setPreferences(prefs);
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

  const save = useCallback(
    async (next: NotificationPreferences) => {
      setPreferences(next);
      setSaving(true);
      try {
        const services = getServices();
        const saved = await notificationsApi.updatePreferences(services.api, next);
        setPreferences(saved);
        showSnackbar('Notification preferences saved.', 'success');
      } catch (e) {
        setError(toAppError(e).message);
        load();
      } finally {
        setSaving(false);
      }
    },
    [load, showSnackbar],
  );

  const rows: {key: keyof NotificationPreferences; label: string; description: string}[] = [
    {key: 'orderUpdates', label: 'Order updates', description: 'Acceptance, printing progress and ready-for-pickup.'},
    {key: 'paymentUpdates', label: 'Payment updates', description: 'Payment success, failure and refunds.'},
    {key: 'marketing', label: 'Offers and news', description: 'Promotions only when the platform sends them.'},
  ];

  return (
    <Screen>
      <TopAppBar title="Notifications" onBack={() => navigation.goBack()} />
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error}
          </Text>
          <Button label="Try again" variant="secondary" onPress={load} />
        </Card>
      ) : null}
      {phase === 'ready' && preferences ? (
        <Card>
          {rows.map((row, index) => (
            <View key={row.key}>
              {index > 0 ? <View style={[styles.separator, {backgroundColor: theme.palette.border}]} /> : null}
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Text variant="body">{row.label}</Text>
                  <Text variant="caption" color="muted">
                    {row.description}
                  </Text>
                </View>
                <Button
                  label={preferences[row.key] ? 'On' : 'Off'}
                  variant={preferences[row.key] ? 'primary' : 'secondary'}
                  onPress={() => save({...preferences, [row.key]: !preferences[row.key]})}
                  disabled={saving}
                  block={false}
                />
              </View>
            </View>
          ))}
          <Text variant="micro" color="muted" style={styles.note}>
            Preferences are stored with your account. Push delivery additionally requires the app to be installed with
            notification permissions enabled.
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  errorCard: {
    marginBottom: 16,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  rowText: {
    flex: 1,
  },
  note: {
    marginTop: 8,
  },
});
