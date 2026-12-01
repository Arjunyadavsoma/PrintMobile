/**
 * Application entry component (Phase 1 placeholder).
 *
 * Renders the framework status honestly: which runtime pieces are initialized
 * and whether the API endpoint is configured. Phases 3+ replace this with
 * real navigation and flows.
 */
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {getEnv, isApiConfigured} from './config/env';

function BootstrapStatus(): React.JSX.Element {
  const env = getEnv();
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Printelyx</Text>
      <Text style={styles.subtitle}>Android engineering foundation</Text>
      <View style={styles.row}>
        <Text style={styles.label}>Runtime</Text>
        <Text style={styles.value}>React Native 0.76 · Hermes</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>API endpoint</Text>
        <Text style={styles.value}>{isApiConfigured() ? env.apiBaseUrl : 'Not configured'}</Text>
      </View>
      <Text style={styles.note}>
        Backend integration is contract-first: no request is made until a Printelyx server address is
        configured.
      </Text>
    </View>
  );
}

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <BootstrapStatus />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#173BD6',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 20,
    fontSize: 14,
    color: '#475069',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#EDF1F7',
  },
  label: {
    fontSize: 14,
    color: '#475069',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F1B33',
    flexShrink: 1,
    textAlign: 'right',
  },
  note: {
    marginTop: 16,
    fontSize: 12,
    color: '#7A8299',
    lineHeight: 18,
  },
});

export default App;
