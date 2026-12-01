/**
 * Splash screen: brand surface shown while boot and session restore run.
 * Never blocks — RootNavigator replaces it as soon as state resolves.
 */
import React from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Text} from '../design-system';
import {colors} from '../design-system';

export function BootstrapScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <View style={styles.mark}>
          <Text variant="title" color="onBrand" style={styles.markText}>
            P
          </Text>
        </View>
        <Text variant="title" color="onBrand" style={styles.name}>
          Printelyx
        </Text>
        <ActivityIndicator color="#FFFFFF" style={styles.loader} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.brand.primary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
    color: '#FFFFFF',
  },
  name: {
    marginTop: 16,
    color: '#FFFFFF',
  },
  loader: {
    marginTop: 48,
  },
});
