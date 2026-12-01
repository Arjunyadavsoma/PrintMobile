/**
 * Shop profile (real contract, Phase 14.9): `GET/PATCH /api/v1/shops/me`
 * (owner-only). Only the real PATCH-able fields are editable; the server
 * validates everything (slug/UPI/coordinates are server-managed).
 */
import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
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
import {merchantApi, MerchantShopProfile} from '../../services/api/saas/merchantApi';
import {getServices} from '../../services/registry';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<MerchantStackParamList, 'MerchantShopProfile'>;

export function MerchantShopProfileScreen({navigation}: Props) {
  const {show: showSnackbar} = useSnackbar();
  const [profile, setProfile] = useState<MerchantShopProfile | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({name: '', phone: '', address: '', description: '', city: ''});

  const applyProfile = (result: MerchantShopProfile) => {
    setProfile(result);
    setForm({
      name: result.name,
      phone: result.phone,
      address: result.address,
      description: result.description ?? '',
      city: result.city ?? '',
    });
  };

  const load = useCallback(async () => {
    try {
      const services = getServices();
      applyProfile(await merchantApi.getShopProfile(services.api));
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
    if (!profile) {
      return;
    }
    setSaving(true);
    try {
      const services = getServices();
      const updated = await merchantApi.updateShopProfile(services.api, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        description: form.description.trim() === '' ? null : form.description.trim(),
        city: form.city.trim() === '' ? null : form.city.trim(),
        acceptingOrders: profile.acceptingOrders,
      });
      applyProfile(updated);
      showSnackbar('Shop profile saved.', 'success');
    } catch (e) {
      showSnackbar(toAppError(e).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAcceptingOrders = async () => {
    if (!profile) {
      return;
    }
    setSaving(true);
    try {
      const services = getServices();
      const updated = await merchantApi.updateShopProfile(services.api, {
        acceptingOrders: !profile.acceptingOrders,
      });
      setProfile(updated);
      showSnackbar(updated.acceptingOrders ? 'Shop is accepting orders.' : 'Shop paused — new orders blocked.', 'success');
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
      {phase === 'ready' && profile ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <View style={styles.statusRow}>
            <StatusBadge label={profile.isActive ? 'Active' : 'Inactive'} tone={profile.isActive ? 'success' : 'neutral'} />
            <Button
              label={profile.acceptingOrders ? 'Pause new orders' : 'Resume new orders'}
              variant={profile.acceptingOrders ? 'secondary' : 'primary'}
              onPress={toggleAcceptingOrders}
              loading={saving}
              block={false}
            />
          </View>
          <Card style={styles.formCard}>
            <TextInput label="Shop name" value={form.name} onChangeText={text => setForm(prev => ({...prev, name: text}))} />
            <TextInput label="Phone" value={form.phone} onChangeText={text => setForm(prev => ({...prev, phone: text}))} keyboardType="phone-pad" />
            <TextInput label="Address" value={form.address} onChangeText={text => setForm(prev => ({...prev, address: text}))} multiline />
            <TextInput label="City" value={form.city} onChangeText={text => setForm(prev => ({...prev, city: text}))} />
            <TextInput label="Description" value={form.description} onChangeText={text => setForm(prev => ({...prev, description: text}))} multiline />
            <TextSmall>Slug (server-managed): {profile.slug}</TextSmall>
            <TextSmall>UPI ID (server-managed): {profile.upiId}</TextSmall>
          </Card>
          <Button label="Save changes" onPress={save} loading={saving} />
        </ScrollView>
      ) : null}
    </Screen>
  );
}

function TextSmall({children}: {children: React.ReactNode}) {
  return (
    <Card elevation="none" style={styles.smallNote}>
      <Text variant="caption" color="muted">
        {children}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 32,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  formCard: {
    marginTop: 4,
  },
  smallNote: {
    padding: 8,
    marginTop: 8,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
});
