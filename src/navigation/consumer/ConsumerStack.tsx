/**
 * Consumer stack: bottom tabs (Home, Discover — Orders/Alerts/Profile join
 * in Phase 7) plus the push surfaces (shop details, order flow).
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {useTheme} from '../../design-system';
import {ConsumerStackParamList, ConsumerTabParamList, MAIN_TAB_LABELS} from '../types';
import {HomeScreen} from '../../screens/consumer/HomeScreen';
import {DiscoverScreen} from '../../screens/consumer/DiscoverScreen';
import {ShopDetailsScreen} from '../../screens/consumer/ShopDetailsScreen';
import {DocumentUploadScreen} from '../../screens/consumer/DocumentUploadScreen';
import {PrintConfigurationScreen} from '../../screens/consumer/PrintConfigurationScreen';
import {DocumentPreviewScreen} from '../../screens/consumer/DocumentPreviewScreen';
import {PriceSummaryScreen} from '../../screens/consumer/PriceSummaryScreen';
import {CheckoutScreen} from '../../screens/consumer/CheckoutScreen';
import {OrderConfirmationScreen} from '../../screens/consumer/OrderConfirmationScreen';
import {OrderDetailsScreen} from '../../screens/consumer/OrderDetailsScreen';
import {OrdersScreen} from '../../screens/consumer/OrdersScreen';
import {NotificationsScreen} from '../../screens/consumer/NotificationsScreen';
import {NotificationSettingsScreen} from '../../screens/consumer/NotificationSettingsScreen';
import {ProfileScreen} from '../../screens/consumer/ProfileScreen';
import {SupportScreen} from '../../screens/consumer/SupportScreen';

const Stack = createNativeStackNavigator<ConsumerStackParamList>();
const Tabs = createBottomTabNavigator<ConsumerTabParamList>();

function ConsumerTabs() {
  const theme = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={({route}) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.palette.brand.primary,
        tabBarInactiveTintColor: theme.palette.inkMuted,
        tabBarStyle: {height: 56, borderTopColor: theme.palette.border},
        tabBarLabelStyle: {fontSize: 11},
        tabBarIcon: ({color, size}) => {
          const icons = {Home: 'home', Discover: 'search', Orders: 'receipt-long', Notifications: 'notifications', Profile: 'person'} as const;
          return <MaterialIcons name={icons[route.name]} size={size} color={color} />;
        },
      })}>
      <Tabs.Screen name="Home" component={HomeScreen} options={{tabBarLabel: MAIN_TAB_LABELS.Home}} />
      <Tabs.Screen name="Discover" component={DiscoverScreen} options={{tabBarLabel: MAIN_TAB_LABELS.Discover}} />
      <Tabs.Screen name="Orders" component={OrdersScreen} options={{tabBarLabel: MAIN_TAB_LABELS.Orders}} />
      <Tabs.Screen name="Notifications" component={NotificationsScreen} options={{tabBarLabel: MAIN_TAB_LABELS.Notifications}} />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{tabBarLabel: MAIN_TAB_LABELS.Profile}} />
    </Tabs.Navigator>
  );
}

export function ConsumerStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="ConsumerTabs" component={ConsumerTabs} />
      <Stack.Screen name="ShopDetails" component={ShopDetailsScreen} />
      <Stack.Screen name="DocumentUpload" component={DocumentUploadScreen} />
      <Stack.Screen name="PrintConfiguration" component={PrintConfigurationScreen} />
      <Stack.Screen name="DocumentPreview" component={DocumentPreviewScreen} />
      <Stack.Screen name="PriceSummary" component={PriceSummaryScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="OrderConfirmation" component={OrderConfirmationScreen} options={{gestureEnabled: false}} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
      <Stack.Screen name="NotificationSettings" component={NotificationSettingsScreen} />
      <Stack.Screen name="Support" component={SupportScreen} />
    </Stack.Navigator>
  );
}
