import { useEffect, useMemo, useState } from 'react';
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
import { useQuery } from '@tanstack/react-query';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { attendanceApi } from '../../api/attendanceApi';
import { usersApi } from '../../api/usersApi';
import { Loader } from '../../components/Loader';
import { PcbBrandHeader, usePcbHeaderMetrics } from '../../components/pcb/PcbBrandHeader';
import { HomeStackParamList } from '../../navigation/types';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { useOfflineUiOnly } from '../../hooks/useOfflineUiOnly';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme';

const hrCardBg = require('../../../assets/images/pcb/hr-card-bg.jpg');
const hrFaceScan = require('../../../assets/images/pcb/hr-face-scan.png');
const footerWaves = require('../../../assets/images/pcb/footer-waves.png');

function withVersion(url: string | null, version?: string | null) {
  if (!url) return null;
  if (!version) return url;
  const join = url.includes('?') ? '&' : '?';
  return `${url}${join}v=${encodeURIComponent(version)}`;
}

function formatWelcomeDate(date = new Date()) {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function attendanceLabel(status?: string | null, checkedIn?: boolean) {
  if (status === 'PRESENT' || checkedIn) return 'Present';
  if (status === 'ABSENT') return 'Absent';
  if (status === 'HALF_DAY') return 'Half Day';
  if (status === 'ON_LEAVE') return 'On Leave';
  return 'Pending';
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const offlineUiOnly = useOfflineUiOnly();
  const { refreshing, refresh } = useLiveRefresh();
  const { width } = useWindowDimensions();
  const { overlap } = usePcbHeaderMetrics();

  const todayQuery = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => attendanceApi.today(),
    enabled: !offlineUiOnly,
    retry: false,
  });

  const todayLabel = useMemo(() => formatWelcomeDate(), []);
  const attendanceText = attendanceLabel(
    todayQuery.data?.attendance?.status,
    todayQuery.data?.checkedIn,
  );
  const isPresent = attendanceText === 'Present' || attendanceText === 'Half Day';
  const isActive = user?.isActive !== false;
  const roleLabel = user?.designation || user?.department || user?.role || null;
  const faceUri = user?.faceRegistered
    ? withVersion(usersApi.resolvePhotoUrl(user.facePhotoPath ?? null), user.updatedAt)
    : null;
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => {
    setPhotoFailed(false);
  }, [faceUri]);

  // Bypass/offline mode: still show the dashboard UI even if the API is unreachable.
  if (!offlineUiOnly && todayQuery.isLoading && !todayQuery.data) {
    return <Loader message="Loading dashboard..." />;
  }

  const footerHeight = Math.min(width * 0.5, 210);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Image
        source={footerWaves}
        style={[styles.footerWaves, { height: footerHeight }]}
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
          variant="home"
          onRefresh={offlineUiOnly ? undefined : () => void refresh()}
          refreshing={refreshing}
        />

        <View style={[styles.content, { marginTop: -overlap }]}>
          <View style={styles.welcomeCard}>
            <View style={[styles.stripe, styles.stripeWide]} />
            <View style={[styles.stripe, styles.stripeThin]} />

            <View style={styles.avatarRing}>
              {faceUri && !photoFailed ? (
                <Image
                  key={faceUri}
                  source={{ uri: faceUri }}
                  style={styles.avatar}
                  onError={() => setPhotoFailed(true)}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <MaterialCommunityIcons name="face-recognition" size={40} color={colors.textInverse} />
                </View>
              )}
              {user?.faceRegistered ? (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark" size={13} color={colors.textInverse} />
                </View>
              ) : null}
            </View>

            <View style={styles.welcomeBody}>
              <Text style={styles.welcomeTitle}>Welcome Back!</Text>
              <Text style={styles.welcomeName} numberOfLines={1}>
                {user?.fullName || 'Employee'}
              </Text>
              <View style={styles.metaRow}>
                {roleLabel ? (
                  <View style={styles.onlinePill}>
                    <Text style={styles.onlineText} numberOfLines={1}>
                      {roleLabel}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.datePill}>
                  <Ionicons name="calendar-outline" size={12} color={colors.textSecondary} />
                  <Text style={styles.dateText}>{todayLabel}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionBar} />
              <Text style={styles.sectionTitle}>Quick Info</Text>
            </View>
            <Pressable
              style={styles.viewDetails}
              onPress={() => navigation.getParent()?.navigate('Settings' as never)}
              hitSlop={8}
            >
              <Text style={styles.viewDetailsText}>View Details</Text>
              <Ionicons name="chevron-forward" size={15} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.quickCard}>
            <View style={styles.quickItem}>
              <MaterialCommunityIcons name="account-group" size={26} color={colors.primary} />
              <Text style={styles.quickLabel}>Employee ID</Text>
              <Text style={styles.quickValue} numberOfLines={1} adjustsFontSizeToFit>
                {user?.employeeId ?? '—'}
              </Text>
            </View>

            <View style={styles.quickDivider} />

            <View style={styles.quickItem}>
              <MaterialCommunityIcons name="calendar-month" size={24} color={colors.primary} />
              <Text style={styles.quickLabel} numberOfLines={1}>
                {"Today's Attendance"}
              </Text>
              <View style={[styles.statusPill, !isPresent && styles.statusPillPending]}>
                <Ionicons
                  name={isPresent ? 'checkmark-circle' : 'time'}
                  size={14}
                  color={isPresent ? colors.primary : colors.warning}
                />
                <Text style={[styles.statusPillText, !isPresent && { color: colors.warning }]}>
                  {attendanceText}
                </Text>
              </View>
            </View>

            <View style={styles.quickDivider} />

            <View style={styles.quickItem}>
              <MaterialCommunityIcons name="shield-check" size={26} color={colors.primary} />
              <Text style={styles.quickLabel}>Status</Text>
              <Text style={[styles.quickValue, !isActive && { color: colors.danger }]}>
                {isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('HRManagement')}
            style={({ pressed }) => [styles.hrCard, pressed && styles.pressed]}
          >
            <ImageBackground
              source={hrCardBg}
              style={styles.hrCardInner}
              imageStyle={styles.hrCardImage}
              resizeMode="stretch"
            >
              <Image source={hrFaceScan} style={styles.hrFace} resizeMode="contain" />
              <View style={styles.hrBody}>
                <Text style={styles.hrTitle}>HR Management</Text>
                <Text style={styles.hrSubtitle} numberOfLines={2}>
                  Face attendance & worker services
                </Text>
                <View style={styles.openBtn}>
                  <Text style={styles.openBtnText}>Open</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textInverse} />
                </View>
              </View>
            </ImageBackground>
          </Pressable>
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
  footerWaves: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
  },
  scroll: {
    paddingBottom: 28,
  },
  content: {
    paddingHorizontal: 16,
  },
  welcomeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0,107,69,0.08)',
    ...cardShadow,
  },
  stripe: {
    position: 'absolute',
    top: -60,
    height: 220,
    backgroundColor: colors.primaryLight,
    transform: [{ rotate: '35deg' }],
  },
  stripeWide: {
    right: 34,
    width: 26,
    opacity: 0.8,
  },
  stripeThin: {
    right: 8,
    width: 10,
    opacity: 0.6,
  },
  avatarRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: colors.primary,
    padding: 2,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedBadge: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  welcomeBody: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  welcomeName: {
    marginTop: 2,
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '58%',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  onlineText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateText: {
    fontSize: 11.5,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionBar: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: colors.primaryDark,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  viewDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  quickCard: {
    flexDirection: 'row',
    backgroundColor: '#F0F8F4',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,107,69,0.12)',
    shadowColor: '#0B3B2A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  quickItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 4,
  },
  quickLabel: {
    fontSize: 11.5,
    color: colors.text,
    textAlign: 'center',
    fontWeight: '500',
  },
  quickValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
  },
  quickDivider: {
    width: 1,
    backgroundColor: 'rgba(0,107,69,0.15)',
    marginVertical: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#D6F0E2',
  },
  statusPillPending: {
    backgroundColor: colors.warningLight,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  hrCard: {
    marginTop: 16,
    borderRadius: 18,
    backgroundColor: colors.surface,
    ...cardShadow,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  hrCardInner: {
    borderRadius: 18,
    overflow: 'hidden',
    minHeight: 112,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 14,
    gap: 10,
  },
  hrCardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  hrFace: {
    width: 76,
    height: 88,
  },
  hrBody: {
    flex: 1,
    paddingBottom: 4,
  },
  hrTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  hrSubtitle: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
    fontWeight: '500',
  },
  openBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(217,180,91,0.6)',
  },
  openBtnText: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
});
