import * as Location from 'expo-location';
import { Alert, Platform } from 'react-native';

export type GpsCoords = { latitude: number; longitude: number };

/** SmartSWM / CDA: server-stamped attendance still sends device GPS when available. */
export async function getAttendanceLocation(): Promise<GpsCoords | undefined> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    const msg = 'Location permission helps verify field attendance at the venue.';
    if (Platform.OS === 'web') window.alert(msg);
    else Alert.alert('Location', msg);
    return undefined;
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
  };
}