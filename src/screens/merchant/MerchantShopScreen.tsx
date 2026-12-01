/**
 * Merchant shop hub (tab): links to profile, pricing and analytics.
 */
import React from 'react';
import {Card, Divider, ListRow, Screen, Text} from '../../design-system';
import {CompositeScreenProps} from '@react-navigation/native';
import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MerchantTabParamList, MerchantStackParamList} from '../../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MerchantTabParamList, 'MerchantShop'>,
  NativeStackScreenProps<MerchantStackParamList>
>;

export function MerchantShopScreen({navigation}: Props) {
  return (
    <Screen>
      <Text variant="title" style={styles.title}>
        Your shop
      </Text>
      <Card style={styles.card}>
        <ListRow icon="storefront" label="Shop profile" value="Identity & hours" onPress={() => navigation.navigate('MerchantShopProfile')} />
        <Divider />
        <ListRow icon="request-quote" label="Pricing" value="Price list" onPress={() => navigation.navigate('MerchantPricing')} />
        <Divider />
        <ListRow icon="insights" label="Analytics" value="Revenue & volume" onPress={() => navigation.navigate('MerchantAnalytics')} />
      </Card>
      <Text variant="caption" color="muted" style={styles.note}>
        Connected printers and print jobs arrive with the PrintEXE device integration (Phase 9).
      </Text>
    </Screen>
  );
}

const styles = {
  title: {marginTop: 8, marginBottom: 16},
  card: {paddingVertical: 4, paddingHorizontal: 16},
  note: {marginTop: 16},
} as const;
