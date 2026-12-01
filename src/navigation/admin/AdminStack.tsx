/**
 * Admin stack: overview-led navigation with section screens.
 * Access requires an admin-authorized session; the backend enforces it.
 */
import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {AdminStackParamList} from '../types';
import {AdminOverviewScreen} from '../../screens/admin/AdminOverviewScreen';
import {AdminShopsScreen} from '../../screens/admin/AdminShopsScreen';
import {AdminUsersScreen} from '../../screens/admin/AdminUsersScreen';
import {AdminOrdersScreen} from '../../screens/admin/AdminOrdersScreen';
import {AdminPaymentsScreen} from '../../screens/admin/AdminPaymentsScreen';
import {AdminConfigScreen} from '../../screens/admin/AdminConfigScreen';
import {AccountOverviewScreen} from '../../screens/account/AccountOverviewScreen';

const Stack = createNativeStackNavigator<AdminStackParamList>();

export function AdminStack() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="AdminOverview" component={AdminOverviewScreen} />
      <Stack.Screen name="AdminShops" component={AdminShopsScreen} />
      <Stack.Screen name="AdminUsers" component={AdminUsersScreen} />
      <Stack.Screen name="AdminOrders" component={AdminOrdersScreen} />
      <Stack.Screen name="AdminPayments" component={AdminPaymentsScreen} />
      <Stack.Screen name="AdminConfig" component={AdminConfigScreen} />
      <Stack.Screen name="AccountOverview" component={AccountOverviewScreen} />
    </Stack.Navigator>
  );
}
