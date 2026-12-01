/**
 * Merchant stack: bottom tabs (Dashboard, Orders, Shop, Settings) plus
 * push surfaces (order details, profile editor, pricing, analytics).
 * Merchant surfaces use steel-blue accents per the design system.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {useTheme} from '../../design-system';
import {MerchantStackParamList, MerchantTabParamList} from '../types';
import {MerchantDashboardScreen} from '../../screens/merchant/MerchantDashboardScreen';
import {MerchantOrdersScreen} from '../../screens/merchant/MerchantOrdersScreen';
import {MerchantShopScreen} from '../../screens/merchant/MerchantShopScreen';
import {MerchantSettingsScreen} from '../../screens/merchant/MerchantSettingsScreen';
import {MerchantOrderDetailsScreen} from '../../screens/merchant/MerchantOrderDetailsScreen';
import {MerchantShopProfileScreen} from '../../screens/merchant/MerchantShopProfileScreen';
import {MerchantPricingScreen} from '../../screens/merchant/MerchantPricingScreen';
import {MerchantAnalyticsScreen} from '../../screens/merchant/MerchantAnalyticsScreen';
import {NotificationSettingsScreen} from '../../screens/consumer/NotificationSettingsScreen';
import {MerchantPrintersScreen} from '../../screens/merchant/MerchantPrintersScreen';
import {MerchantPrintQueueScreen} from '../../screens/merchant/MerchantPrintQueueScreen';

const Stack = createNativeStackNavigator<MerchantStackParamList>();
const Tabs = createBottomTabNavigator<MerchantTabParamList>();

function MerchantTabs() {
  const theme = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.palette.merchant.steelBlue,
        tabBarInactiveTintColor: theme.palette.inkMuted,
        tabBarStyle: {height: 56, borderTopColor: theme.palette.border},
        tabBarLabelStyle: {fontSize: 11},
        tabBarIcon: ({color, size}) => {
          const icons = {
            MerchantDashboard: 'dashboard',
            MerchantOrders: 'receipt-long',
            MerchantShop: 'storefront',
            MerchantSettings: 'settings',
          } as const;
          return <MaterialIcons name={icons[route.name]} size={size} color={color} />;
        },
      })}>
      <Tabs.Screen name="MerchantDashboard" component={MerchantDashboardScreen} options={{tabBarLabel: 'Dashboard'}} />
      <Tabs.Screen name="MerchantOrders" component={MerchantOrdersScreen} options={{tabBarLabel: 'Orders'}} />
      <Tabs.Screen name="MerchantShop" component={MerchantShopScreen} options={{tabBarLabel: 'Shop'}} />
      <Tabs.Screen name="MerchantSettings" component={MerchantSettingsScreen} options={{tabBarLabel: 'Settings'}} />
    </Tabs.Navigator>
  );
}

export function MerchantStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="MerchantTabs" component={MerchantTabs} />
      <Stack.Screen name="MerchantOrderDetails" component={MerchantOrderDetailsScreen} />
      <Stack.Screen name="MerchantShopProfile" component={MerchantShopProfileScreen} />
      <Stack.Screen name="MerchantPricing" component={MerchantPricingScreen} />
      <Stack.Screen name="MerchantAnalytics" component={MerchantAnalyticsScreen} />
      <Stack.Screen
        name="MerchantNotificationSettings"
        component={NotificationSettingsScreen}
        options={{title: 'Notifications'}}
      />
      <Stack.Screen name="MerchantPrinters" component={MerchantPrintersScreen} />
      <Stack.Screen name="MerchantPrintQueue" component={MerchantPrintQueueScreen} />
    </Stack.Navigator>
  );
}
