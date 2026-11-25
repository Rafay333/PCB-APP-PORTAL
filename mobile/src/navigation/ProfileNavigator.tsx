import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChangePasswordScreen } from '../screens/auth/ChangePasswordScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { ProfileStackParamList } from './types';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}
