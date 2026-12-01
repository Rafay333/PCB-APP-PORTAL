import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/home/HomeScreen';
import { HRManagementScreen } from '../screens/hr/HRManagementScreen';
import { RegisterFaceScreen } from '../screens/hr/RegisterFaceScreen';
import { AttendanceLogScreen } from '../screens/hr/AttendanceLogScreen';
import { AttendanceScreen } from '../screens/attendance/AttendanceScreen';
import { HomeStackParamList } from './types';

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeDashboard" component={HomeScreen} />
      <Stack.Screen name="HRManagement" component={HRManagementScreen} />
      <Stack.Screen name="RegisterFace" component={RegisterFaceScreen} />
      <Stack.Screen name="Attendance" component={AttendanceScreen} />
      <Stack.Screen name="AttendanceLog" component={AttendanceLogScreen} />
    </Stack.Navigator>
  );
}
