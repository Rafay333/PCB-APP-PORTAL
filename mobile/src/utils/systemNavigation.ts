import { Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';

/** Keep the Android system buttons off the tab bar. They come back after dialogs and the camera. */
export function hideSystemNavigation() {
  if (Platform.OS !== 'android') return;
  void NavigationBar.setVisibilityAsync('hidden');
}
