import { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeNavigator } from './HomeNavigator';
import { ReportsScreen } from '../screens/reports/ReportsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { colors } from '../theme';
import { confirmLogout } from '../utils/confirmLogout';
import { EmployeeTabParamList } from './types';

const Tabs = createBottomTabNavigator<EmployeeTabParamList>();

type IonName = ComponentProps<typeof Ionicons>['name'];

function LogoutPlaceholder() {
  return <View style={styles.placeholder} />;
}

function tabIcon(name: IonName, focusedName: IonName) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <Ionicons name={focused ? focusedName : name} size={24} color={color} />
  );
}

function tabLabel(label: string) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <View style={styles.labelWrap}>
      <Text style={[styles.label, { color }, focused && styles.labelActive]}>{label}</Text>
      <View style={[styles.activeBar, !focused && styles.activeBarHidden]} />
    </View>
  );
}

export function AppNavigator() {
  return (
    <Tabs.Navigator
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.item,
      }}
    >
      <Tabs.Screen
        name="Home"
        component={HomeNavigator}
        options={{
          tabBarIcon: tabIcon('home-outline', 'home'),
          tabBarLabel: tabLabel('Home'),
          tabBarItemStyle: [styles.item, styles.itemFirst],
        }}
      />
      <Tabs.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart'),
          tabBarLabel: tabLabel('Reports'),
        }}
      />
      <Tabs.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarIcon: tabIcon('settings-outline', 'settings'),
          tabBarLabel: tabLabel('Settings'),
        }}
      />
      <Tabs.Screen
        name="Logout"
        component={LogoutPlaceholder}
        options={{
          tabBarIcon: tabIcon('log-out-outline', 'log-out-outline'),
          tabBarLabel: tabLabel('Logout'),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            confirmLogout();
          },
        }}
      />
    </Tabs.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: 74,
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 6,
    shadowColor: '#0B3B2A',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 16,
  },
  item: {
    borderLeftWidth: 1,
    borderLeftColor: '#E6ECEA',
    marginVertical: 4,
  },
  itemFirst: {
    borderLeftWidth: 0,
  },
  labelWrap: {
    alignItems: 'center',
    marginTop: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelActive: {
    fontWeight: '800',
  },
  activeBar: {
    marginTop: 4,
    width: 26,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primaryDark,
  },
  activeBarHidden: {
    backgroundColor: 'transparent',
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
