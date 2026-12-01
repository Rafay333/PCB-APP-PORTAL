import { ComponentProps } from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { PcbBrandHeader, usePcbHeaderMetrics } from '../../components/pcb/PcbBrandHeader';
import { HomeStackParamList } from '../../navigation/types';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { useOfflineUiOnly } from '../../hooks/useOfflineUiOnly';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme';

const bannerBg = require('../../../assets/images/pcb/face-banner-bg.jpg');
const bannerIcon = require('../../../assets/images/pcb/face-banner-icon.jpg');
const footerLeft = require('../../../assets/images/pcb/footer-left.png');
const footerRight = require('../../../assets/images/pcb/footer-right.png');

type Nav = NativeStackNavigationProp<HomeStackParamList>;
type McIcon = ComponentProps<typeof MaterialCommunityIcons>['name'];

const services: Array<{
  key: 'RegisterFace' | 'Attendance' | 'AttendanceLog';
  title: string;
  description: string;
  icon: McIcon;
  clockBadge: boolean;
}> = [
  {
    key: 'RegisterFace',
    title: 'Register Face',
    description: 'Register your face for biometric attendance and verification.',
    icon: 'face-recognition',
    clockBadge: true,
  },
  {
    key: 'Attendance',
    title: 'Attendance',
    description: 'Mark check-in or check-out. One photo is checked, then the time is saved.',
    icon: 'calendar-month-outline',
    clockBadge: true,
  },
  {
    key: 'AttendanceLog',
    title: 'Attendance Log',
    description: 'Check detailed attendance log with date and time.',
    icon: 'clipboard-account-outline',
    clockBadge: false,
  },
];

export function HRManagementScreen() {
  const navigation = useNavigation<Nav>();
  const faceRegistered = useAuthStore((s) => s.user?.faceRegistered);
  const offlineUiOnly = useOfflineUiOnly();
  const { refreshing, refresh } = useLiveRefresh();
  const { width } = useWindowDimensions();
  const { overlap } = usePcbHeaderMetrics();

  const rightWidth = Math.min(width * 0.46, 220);
  const leftWidth = Math.min(width * 0.78, 360);
  const faceStatusLabel = faceRegistered ? 'Registered' : 'Not registered';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image
        source={footerLeft}
        style={[styles.footerLeft, { width: leftWidth, height: leftWidth * (250 / 432) }]}
        resizeMode="stretch"
      />
      <Image
        source={footerRight}
        style={[styles.footerRight, { width: rightWidth, height: rightWidth * (580 / 428) }]}
        resizeMode="stretch"
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          offlineUiOnly ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          )
        }
      >
        <PcbBrandHeader
          variant="hr"
          title="HR Management"
          subtitle="Your Employee Services"
          onBack={() => navigation.goBack()}
          onRefresh={offlineUiOnly ? undefined : () => void refresh()}
          refreshing={refreshing}
        />

        <View style={[styles.content, { marginTop: -overlap }]}>
          <ImageBackground
            source={bannerBg}
            style={styles.banner}
            imageStyle={styles.bannerImage}
            resizeMode="cover"
          >
            <View style={styles.bannerIconTile}>
              <Image source={bannerIcon} style={styles.bannerIcon} />
            </View>
            <View style={styles.bannerDivider} />
            <View style={styles.bannerBody}>
              <Text style={styles.bannerTitle}>Face Recognition HR</Text>
              <Text style={styles.bannerDesc}>
                Scan your face for attendance and access HR services with ease.
              </Text>
              <View style={styles.availablePill}>
                <View
                  style={[
                    styles.availableDot,
                    !faceRegistered && styles.availableDotMuted,
                  ]}
                />
                <Text style={styles.availableText}>{faceStatusLabel}</Text>
              </View>
            </View>
          </ImageBackground>

          {services.map((service) => (
            <Pressable
              key={service.key}
              accessibilityRole="button"
              onPress={() => navigation.navigate(service.key)}
              style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
            >
              <View style={styles.serviceSwoosh} />
              <View style={styles.serviceSwooshThin} />

              <View style={styles.iconTile}>
                <MaterialCommunityIcons name={service.icon} size={34} color={colors.primaryDark} />
                {service.clockBadge ? (
                  <View style={styles.clockBadge}>
                    <MaterialCommunityIcons name="clock-outline" size={12} color={colors.textInverse} />
                  </View>
                ) : null}
              </View>

              <View style={styles.serviceDivider} />

              <View style={styles.serviceBody}>
                <Text style={styles.serviceTitle}>{service.title}</Text>
                <Text style={styles.serviceDesc}>{service.description}</Text>
              </View>

              <View style={styles.chevronBtn}>
                <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const cardShadow = {
  shadowColor: '#0B3B2A',
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 5 },
  elevation: 4,
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  footerLeft: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  footerRight: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  scroll: {
    paddingBottom: 40,
  },
  content: {
    paddingHorizontal: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 14,
    minHeight: 138,
    marginBottom: 18,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(217,180,91,0.35)',
    ...cardShadow,
    shadowOpacity: 0.25,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  bannerIconTile: {
    width: 88,
    height: 88,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  bannerIcon: {
    width: '100%',
    height: '100%',
  },
  bannerDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  bannerBody: {
    flex: 1,
  },
  bannerTitle: {
    color: colors.textInverse,
    fontSize: 18,
    fontWeight: '800',
  },
  bannerDesc: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 12.5,
    lineHeight: 18,
  },
  availablePill: {
    marginTop: 10,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E3F6EC',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  availableDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.online,
  },
  availableDotMuted: {
    backgroundColor: colors.warning,
  },
  availableText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 104,
    paddingVertical: 16,
    paddingLeft: 14,
    paddingRight: 14,
    marginBottom: 14,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(0,107,69,0.08)',
    overflow: 'hidden',
    ...cardShadow,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  serviceSwoosh: {
    position: 'absolute',
    right: -40,
    top: -70,
    width: 190,
    height: 110,
    borderRadius: 95,
    backgroundColor: '#E5F5EE',
    opacity: 0.9,
    transform: [{ rotate: '-12deg' }],
  },
  serviceSwooshThin: {
    position: 'absolute',
    right: -30,
    top: -48,
    width: 150,
    height: 80,
    borderRadius: 75,
    borderBottomWidth: 2,
    borderColor: 'rgba(0,107,69,0.12)',
    transform: [{ rotate: '-12deg' }],
  },
  iconTile: {
    width: 66,
    height: 66,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockBadge: {
    position: 'absolute',
    right: 9,
    bottom: 9,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceDivider: {
    width: 1,
    height: 52,
    backgroundColor: 'rgba(0,107,69,0.15)',
  },
  serviceBody: {
    flex: 1,
  },
  serviceTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  serviceDesc: {
    marginTop: 5,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.text,
  },
  chevronBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
