/**
 * Support (B14): FAQs about using the app (real, self-contained help),
 * contact channels via device mail/phone apps, and order-scoped problem
 * reporting. Backend ticket history is contract-pending (TD-001) — no
 * fake ticket UI exists.
 */
import React from 'react';
import {Linking, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Card, Screen, Text, TopAppBar, useTheme} from '../../design-system';
import {getEnv} from '../../config/env';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'Support'>;

const FAQS: {question: string; answer: string}[] = [
  {
    question: 'How do I find a print shop?',
    answer:
      'Open Discover and search by name, service or place. With location on, shops are sorted by distance; without it, all shops on your server are listed.',
  },
  {
    question: 'Which files can I print?',
    answer:
      'PDF, JPG and PNG up to 25 MB each. The shop\'s server verifies the page count after upload — your bill always uses that verified count.',
  },
  {
    question: 'How does mixed color printing work?',
    answer:
      'Choose "Mixed (per page)" and add page ranges for color pages (for example 1–3). Every page you do not list prints in black & white.',
  },
  {
    question: 'When is my order actually paid?',
    answer:
      'Only when the server confirms the payment. The app shows "Payment is being confirmed" until then — it never declares success early.',
  },
  {
    question: 'How do I connect this app to my own Printelyx server?',
    answer:
      'On the sign-in screen, tap "Server: not configured" and enter your Printelyx SaaS API address. The address is stored on this device only.',
  },
];

export function SupportScreen({navigation}: Props) {
  const theme = useTheme();
  const apiConfigured = getEnv().apiBaseUrl !== '';

  const reportIssue = () => {
    const subject = encodeURIComponent('Printelyx Android — issue report');
    const body = encodeURIComponent(
      `Please describe what happened:\n\n\nApp: Printelyx 0.1.0 (Android)\nServer: ${apiConfigured ? getEnv().apiBaseUrl : 'not configured'}`,
    );
    Linking.openURL(`mailto:support@printelyx.invalid?subject=${subject}&body=${body}`).catch(() => undefined);
  };

  return (
    <Screen>
      <TopAppBar title="Help & support" onBack={() => navigation.goBack()} />
      <Text variant="subheading" style={styles.sectionTitle}>
        Frequently asked
      </Text>
      {FAQS.map(faq => (
        <Card key={faq.question} elevation="none" style={styles.faqCard}>
          <View style={styles.faqHeader}>
            <MaterialIcons name="help-outline" size={18} color={theme.palette.brand.primary} />
            <Text variant="subheading" style={styles.faqQuestion}>
              {faq.question}
            </Text>
          </View>
          <Text variant="caption" color="secondary">
            {faq.answer}
          </Text>
        </Card>
      ))}
      <Text variant="subheading" style={styles.sectionTitle}>
        Contact
      </Text>
      <Card style={styles.contactCard}>
        <Text variant="body" color="secondary">
          The contact channels and issue-reporting address are provided by your Printelyx server configuration. Until the
          backend contract is connected, use your shop or platform contact.
        </Text>
        <MaterialIcons.Button
          name="mail-outline"
          backgroundColor={theme.palette.brand.primary}
          onPress={reportIssue}
          style={styles.reportButton}>
          Report an issue
        </MaterialIcons.Button>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    marginTop: 16,
    marginBottom: 12,
  },
  faqCard: {
    marginBottom: 8,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  faqQuestion: {
    flex: 1,
  },
  contactCard: {
    gap: 12,
  },
  reportButton: {
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
