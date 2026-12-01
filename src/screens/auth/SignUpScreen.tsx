/**
 * Shop registration — the REAL SaaS register contract (Phase 14.3).
 * `POST /api/v1/auth/register` creates an OWNER account + a shop (the
 * SaaS has no customer email registration; customers are guests).
 * Verified fields: email, password (8–200), phone (Indian), name,
 * shopName, slug (lowercase alnum+hyphens), upiId, address/city/state/
 * pincode, latitude/longitude, services allowlist, paymentMethods.
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {
  Button,
  Card,
  PasswordInput,
  Screen,
  Text,
  TextInput,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {validateEmail, validateName, validatePassword, validateRequired} from '../../core/validation';
import {useSessionStore} from '../../stores/session';
import {RegisterShopInput} from '../../services/api/saas/authApi';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AuthStackParamList, RootStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList & RootStackParamList, 'SignUp'>;

export function SignUpScreen({navigation}: Props) {
  const theme = useTheme();
  const registerShop = useSessionStore(s => s.registerShop);
  const pending = useSessionStore(s => s.pending);
  const error = useSessionStore(s => s.error);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    shopName: '',
    slug: '',
    upiId: '',
    address: '',
    city: '',
  });
  const [issues, setIssues] = useState<Record<string, string | undefined>>({});

  const set = (key: keyof typeof form) => (text: string) => {
    setForm(prev => ({...prev, [key]: text}));
    setIssues(prev => ({...prev, [key]: undefined}));
  };

  const validate = (): boolean => {
    const next: Record<string, string | undefined> = {
      name: validateName(form.name) ?? undefined,
      email: validateEmail(form.email) ?? undefined,
      password: validatePassword(form.password) ?? undefined,
      phone: validateRequired(form.phone.replace(/\D/g, ''), 'Phone') ?? undefined,
      shopName: validateName(form.shopName) ?? undefined,
      slug: validateRequired(form.slug, 'Shop address (slug)') ?? undefined,
      upiId: validateRequired(form.upiId, 'UPI ID') ?? undefined,
    };
    if (form.slug !== '' && !/^[a-z0-9-]{2,60}$/.test(form.slug)) {
      next.slug = 'Use lowercase letters, numbers and hyphens (2–60 chars).';
    }
    if (form.phone.replace(/\D/g, '').length !== 10) {
      next.phone = 'Enter a 10-digit phone number.';
    }
    setIssues(next);
    return !next.name && !next.email && !next.password && !next.phone && !next.shopName && !next.slug && !next.upiId;
  };

  const submit = async () => {
    if (!validate()) {
      return;
    }
    const input: RegisterShopInput = {
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.replace(/\D/g, ''),
      name: form.name.trim(),
      shopName: form.shopName.trim(),
      slug: form.slug.trim(),
      upiId: form.upiId.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      services: ['bw_print', 'color_print'],
      paymentMethods: 'both',
    };
    try {
      await registerShop(input);
    } catch {
      // Errors surface through the store banner below (e.g. SLUG_TAKEN).
    }
  };

  return (
    <Screen keyboardShouldAvoid>
      <TopAppBar title="Register your shop" onBack={() => navigation.goBack()} />
      <View style={styles.header}>
        <Text variant="heading">Register your print shop</Text>
        <Text variant="body" color="secondary" style={styles.subtitle}>
          Creates a shop owner account on the Printelyx platform. Customers do not need an account.
        </Text>
      </View>
      {error ? (
        <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
          <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
            {error.message}
          </Text>
        </Card>
      ) : null}
      <TextInput label="Your name" value={form.name} onChangeText={set('name')} placeholder="Arjun Yadav" error={issues.name ?? null} />
      <TextInput label="Email" value={form.email} onChangeText={set('email')} placeholder="you@example.com" keyboardType="email-address" error={issues.email ?? null} />
      <PasswordInput label="Password" value={form.password} onChangeText={set('password')} placeholder="At least 8 characters" error={issues.password ?? null} />
      <TextInput label="Phone" value={form.phone} onChangeText={set('phone')} placeholder="9876543210" keyboardType="phone-pad" error={issues.phone ?? null} />
      <TextInput label="Shop name" value={form.shopName} onChangeText={set('shopName')} placeholder="Campus Print" error={issues.shopName ?? null} />
      <TextInput
        label="Shop address (slug)"
        value={form.slug}
        onChangeText={set('slug')}
        placeholder="campus-print"
        autoCapitalize="none"
        error={issues.slug ?? null}
        hint="Lowercase letters, numbers and hyphens — becomes your shop's link."
      />
      <TextInput label="UPI ID" value={form.upiId} onChangeText={set('upiId')} placeholder="shop@upi" autoCapitalize="none" error={issues.upiId ?? null} />
      <TextInput label="Address (optional)" value={form.address} onChangeText={set('address')} placeholder="Street, area" />
      <TextInput label="City (optional)" value={form.city} onChangeText={set('city')} placeholder="Pune" />
      <Button label="Create shop account" onPress={submit} loading={pending} />
      <View style={styles.signInRow}>
        <Text variant="caption" color="secondary">
          Already have a shop account?{' '}
        </Text>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back to sign in">
          <Text variant="caption" weight="600" style={{color: theme.palette.brand.primary}}>
            Sign in
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginVertical: 24,
  },
  subtitle: {
    marginTop: 8,
  },
  errorCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  signInRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    marginTop: 32,
  },
});
