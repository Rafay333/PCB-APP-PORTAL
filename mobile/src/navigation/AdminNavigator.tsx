import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { AttendanceReportScreen } from '../screens/admin/AttendanceReportScreen';
import { EmployeesScreen } from '../screens/admin/EmployeesScreen';
import { colors } from '../theme';

const Tab = createBottomTabNavigator();

export function AdminNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tab.Screen
        name="Employees"
        component={EmployeesScreen}
        options={{
          tabBarIcon: ({ color }) => <Text style={{ color }}>E</Text>,
        }}
      />
      <Tab.Screen
        name="AttendanceReport"
        component={AttendanceReportScreen}
        options={{
          title: 'Reports',
          tabBarIcon: ({ color }) => <Text style={{ color }}>R</Text>,
        }}
      />
    </Tab.Navigator>
  );
}
