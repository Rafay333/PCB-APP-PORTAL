import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const splashBg = require('../../../assets/images/splash-bg.png');

export function SplashScreen() {
  const { width, height } = useWindowDimensions();

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image
        source={splashBg}
        style={{ width, height }}
        resizeMode="cover"
        accessibilityLabel="PCB splash"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B3D2E',
  },
});
