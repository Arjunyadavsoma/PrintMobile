/**
 * Merchant shop profile (C7): editable shop identity, contact and
 * operating hours. Validation is server-authoritative; field errors from
 * the backend are surfaced inline.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  Divider,
  ErrorState,
  PageLoading,
  Screen,
  StatusBadge,
  Text,
  TextInput,
  TopAppBar,
  useSnackbar,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {merchantApi, MerchantShopProfilePatch} from '../../services/api/merchant';
/** Legacy shape until Phase 14.9 rewires this screen to /shops/me. */
type Shop = {
  name: string;
  description?: string | null;
  phone?: string | null;
  email?: string | null;
  address: string;
  verified?: boolean;
  operatingHours?: {day: number; opens: string; closes: string}[] | null;
  services?: {name: string}[];
};
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantShopProfile'>;

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function MerchantShopProfileScreen({navigation}: Props) {
  const {show: showSnackbar} = useSnackbar();
  const [shop, setShop] = useState<Shop | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [hours, setHours] = useState<{day: number; opens: string; closes: string}[]>([]);

  const applyShop = (result: Shop) => {
    setShop(result);
    setName(result.name);
    setDescription('');
    setPhone(result.phone ?? '');
    setEmail(result.email ?? '');
    setAddress(result.address);
    setHours((result.operatingHours ?? []).map(entry => ({day: entry.day, opens: entry.opens, closes: entry.closes})));
  };

  const load = useCallback(async () => {
    try {
      const services = getServices();
      const result = (await merchantApi.getShopProfile(services.api)) as Shop;
      applyShop(result);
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

  const save = async () => {
    setSaving(true);
    try {
      const services = getServices();
      const patch: MerchantShopProfilePatch = {
        name: name.trim(),
        description: description.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        operatingHours: hours,
      };
      const updated = (await merchantApi.updateShopProfile(services.api, patch)) as Shop;
      applyShop(updated);
      showSnackbar('Shop profile saved.', 'success');
    } catch (e) {
      showSnackbar(toAppError(e).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <TopAppBar title="Shop profile" onBack={() => navigation.goBack()} />
      {phase === 'loading' ? <PageLoading /> : null}
      {phase === 'error' ? (
        <ErrorState message={error ?? 'Could not load the shop profile.'} retryable onRetry={load} />
      ) : null}
      {phase === 'ready' && shop ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {shop.verified ? (
            <StatusBadge label="Verified shop" tone="success" />
          ) : (
            <StatusBadge label="Verification pending" tone="warning" />
          )}
          <Card style={styles.formCard}>
            <TextInput label="Shop name" value={name} onChangeText={setName} placeholder="Campus Print" />
            <TextInput label="Description" value={description} onChangeText={setDescription} placeholder="What your shop offers" multiline />
            <TextInput label="Phone" value={phone} onChangeText={setPhone} placeholder="+91…" keyboardType="phone-pad" />
            <TextInput label="Email" value={email} onChangeText={setEmail} placeholder="shop@example.com" keyboardType="email-address" />
            <TextInput label="Address" value={address} onChangeText={setAddress} placeholder="Street, city" multiline />
          </Card>
          <Card style={styles.formCard}>
            <Text variant="subheading">Operating hours</Text>
            {DAY_NAMES.map((dayName, dayIndex) => {
              const entry = hours.find(candidate => candidate.day === dayIndex);
              return (
                <View key={dayName} style={styles.hoursRow}>
                  <Text variant="body" style={styles.hoursDay}>
                    {dayName}
                  </Text>
                  <View style={styles.hoursInputs}>
                    <TextInput
                      value={entry?.opens ?? ''}
                      onChangeText={text =>
                        setHours(prev => {
                          const rest = prev.filter(candidate => candidate.day !== dayIndex);
                          return text === '' ? rest : [...rest, {day: dayIndex, opens: text, closes: entry?.closes ?? ''}];
                        })
                      }
                      placeholder="09:00"
                      keyboardType="numbers-and-punctuation"
                    />
                    <Text variant="body" color="muted">
                      –
                    </Text>
                    <TextInput
                      value={entry?.closes ?? ''}
                      onChangeText={text =>
                        setHours(prev => {
                          const rest = prev.filter(candidate => candidate.day !== dayIndex);
                          return text === '' ? rest : [...rest, {day: dayIndex, opens: entry?.opens ?? '', closes: text}];
                        })
                      }
                      placeholder="18:00"
                      keyboardType="numbers-and-punctuation"
                    />
                  </View>
                </View>
              );
            })}
            <Text variant="micro" color="muted">
              Leave a day empty when the shop is closed. The server validates the final schedule.
            </Text>
          </Card>
          <Divider />
          <Button label="Save changes" onPress={save} loading={saving} />
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },
  formCard: {
    marginTop: 16,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 8,
  },
  hoursDay: {
    width: 90,
    paddingTop: 14,
  },
  hoursInputs: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
