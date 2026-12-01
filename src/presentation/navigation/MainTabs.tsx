import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useOrders } from '../context/OrdersContext';
import { useRequests } from '../context/RequestsContext';
import { CatalogScreen } from '../screens/CatalogScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { RequestsScreen } from '../screens/RequestsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { colors, fonts } from '../theme';
import { activeUrgent } from '../utils/requests';
import { AnimatedTabBar } from './AnimatedTabBar';
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

export function MainTabs() {
  const { requests } = useRequests();
  const { orders } = useOrders();
  const activeClinicCount = requests.filter((r) => r.estado !== 'FINALIZADO').length;
  const hasUrgentClinic = activeUrgent(requests).length > 0;
  const activeOrdersCount = orders.filter(
    (o) => o.estado === 'PENDIENTE' || o.estado === 'EN_PROCESO',
  ).length;

  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarLabel: 'Inicio' }}
      />
      <Tab.Screen
        name="Requests"
        component={RequestsScreen}
        options={{
          tabBarLabel: 'Clínica',
          tabBarBadge: activeClinicCount > 0 ? activeClinicCount : undefined,
          tabBarBadgeStyle: hasUrgentClinic ? styles.urgentBadge : styles.clinicBadge,
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          tabBarLabel: 'Pedidos',
          tabBarBadge: activeOrdersCount > 0 ? activeOrdersCount : undefined,
          tabBarBadgeStyle: styles.ordersBadge,
        }}
      />
      <Tab.Screen
        name="Catalog"
        component={CatalogScreen}
        options={{ tabBarLabel: 'Catálogo' }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarLabel: 'Ajustes' }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  clinicBadge: {
    backgroundColor: colors.primary,
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  urgentBadge: {
    backgroundColor: colors.danger,
    fontFamily: fonts.bold,
    fontSize: 10,
  },
  ordersBadge: {
    backgroundColor: colors.accent,
    fontFamily: fonts.bold,
    fontSize: 10,
  },
});
