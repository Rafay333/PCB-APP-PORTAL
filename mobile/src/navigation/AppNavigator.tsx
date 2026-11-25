import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { HomeScreen } from '../screens/home/HomeScreen';
import { AttendanceScreen } from '../screens/attendance/AttendanceScreen';
import { LeaveScreen } from '../screens/leave/LeaveScreen';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme';
import { AdminNavigator } from './AdminNavigator';
import { ProfileNavigator } from './ProfileNavigator';
import { EmployeeTabParamList, ManagerTabParamList } from './types';

const EmployeeTabs = createBottomTabNavigator<EmployeeTabParamList>();
const ManagerTabs = createBottomTabNavigator<ManagerTabParamList>();

function TabIcon({ label, color }: { label: string; color: string }) {
  return <Text style={{ color, fontSize: 16 }}>{label}</Text>;
}

export function AppNavigator() {
  const role = useAuthStore((s) => s.user?.role);
  const isManagerial = role === 'ADMIN' || role === 'MANAGER';

  if (isManagerial) {
    return (
      <ManagerTabs.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
        }}
      >
        <ManagerTabs.Screen
          name="Home"
          component={HomeScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon label="⌂" color={color} /> }}
        />
        <ManagerTabs.Screen
          name="Attendance"
          component={AttendanceScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon label="⏱" color={color} /> }}
        />
        <ManagerTabs.Screen
          name="Leave"
          component={LeaveScreen}
          options={{ tabBarIcon: ({ color }) => <TabIcon label="✈" color={color} /> }}
        />
        <ManagerTabs.Screen
          name="Admin"
          component={AdminNavigator}
          options={{
            title: 'Manage',
            tabBarIcon: ({ color }) => <TabIcon label="☰" color={color} />,
          }}
        />
        <ManagerTabs.Screen
          name="Profile"
          component={ProfileNavigator}
          options={{ tabBarIcon: ({ color }) => <TabIcon label="◎" color={color} /> }}
        />
      </ManagerTabs.Navigator>
    );
  }

  return (
    <EmployeeTabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <EmployeeTabs.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon label="⌂" color={color} /> }}
      />
      <EmployeeTabs.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon label="⏱" color={color} /> }}
      />
      <EmployeeTabs.Screen
        name="Leave"
        component={LeaveScreen}
        options={{ tabBarIcon: ({ color }) => <TabIcon label="✈" color={color} /> }}
      />
      <EmployeeTabs.Screen
        name="Profile"
        component={ProfileNavigator}
        options={{ tabBarIcon: ({ color }) => <TabIcon label="◎" color={color} /> }}
      />
    </EmployeeTabs.Navigator>
  );
}
