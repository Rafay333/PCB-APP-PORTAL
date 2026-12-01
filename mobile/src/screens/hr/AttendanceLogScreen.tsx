import { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { attendanceApi } from '../../api/attendanceApi';
import { usersApi } from '../../api/usersApi';
import {
  FaceHrDaySummary,
  FaceHrHero,
  FaceHrLogDayCard,
  FaceHrPage,
  FaceHrSavedSheet,
} from '../../components/faceHr/FaceHrUi';
import { EmptyState } from '../../components/EmptyState';
import { Loader } from '../../components/Loader';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { useOfflineUiOnly } from '../../hooks/useOfflineUiOnly';
import { colors } from '../../theme';
import { formatDate, formatDateTime } from '../../utils/date';

function monthLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

function clock(value?: string | null) {
  if (!value) return null;
  return formatDateTime(value);
}

export function AttendanceLogScreen() {
  const navigation = useNavigation();
  const offlineUiOnly = useOfflineUiOnly();
  const { refreshing, refresh } = useLiveRefresh();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [search, setSearch] = useState('');
  const [opened, setOpened] = useState<{
    message: string;
    photo: string | null;
    time: string;
    latitude?: number | null;
    longitude?: number | null;
  } | null>(null);

  const monthlyQuery = useQuery({
    queryKey: ['attendance', 'monthly', year, month],
    queryFn: () => attendanceApi.monthly(year, month),
    enabled: !offlineUiOnly,
    retry: false,
  });

  const records = monthlyQuery.data?.records ?? [];
  const summary = monthlyQuery.data?.summary;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const hay = `${formatDate(r.date)} ${r.status}`.toLowerCase();
      return hay.includes(q);
    });
  }, [records, search]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  if (!offlineUiOnly && monthlyQuery.isLoading && !monthlyQuery.data) {
    return <Loader message="Loading attendance log..." />;
  }

  const present = summary?.present ?? records.filter((r) => r.status === 'PRESENT').length;
  const checkedIn = records.filter((r) => Boolean(r.checkInAt)).length;
  const checkedOut = records.filter((r) => Boolean(r.checkOutAt)).length;

  return (
    <FaceHrPage
      title="Attendance log"
      onBack={() => navigation.goBack()}
      onRefresh={offlineUiOnly ? undefined : () => void refresh()}
      refreshing={refreshing}
    >
      <StatusBar style="light" />
      <FaceHrSavedSheet
        visible={opened != null}
        message={opened?.message ?? ''}
        photoUri={opened?.photo}
        latitude={opened?.latitude}
        longitude={opened?.longitude}
        time={opened?.time}
        onClose={() => setOpened(null)}
      />
      <ScrollView
        contentContainerStyle={styles.content}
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
        <FaceHrHero
          icon="checkbox-outline"
          title="Face attendance log"
          subtitle="Daily check-in and check-out tracks, with date and time details."
          colors={['#1D4ED8', colors.primary, colors.deepGreen] as const}
        />

        <View style={{ height: 16 }} />

        <View style={styles.monthBar}>
          <Pressable onPress={() => shiftMonth(-1)} style={styles.monthBtn} hitSlop={8}>
            <Ionicons name="chevron-back" size={18} color={colors.primaryDark} />
          </Pressable>
          <Text style={styles.monthLabel}>{monthLabel(year, month)}</Text>
          <Pressable onPress={() => shiftMonth(1)} style={styles.monthBtn} hitSlop={8}>
            <Ionicons name="chevron-forward" size={18} color={colors.primaryDark} />
          </Pressable>
        </View>

        <View style={{ height: 12 }} />
        <FaceHrDaySummary present={present} checkedIn={checkedIn} checkedOut={checkedOut} />

        <View style={{ height: 12 }} />
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search date or status"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
          />
        </View>

        <View style={{ height: 16 }} />

        {visible.length === 0 ? (
          <EmptyState
            title="No attendance"
            description="Check-in and check-out for this month will show here."
          />
        ) : (
          visible.map((record) => (
            <FaceHrLogDayCard
              key={record.id}
              dateLabel={formatDate(record.date)}
              status={record.status}
              checkIn={clock(record.checkInAt)}
              checkOut={clock(record.checkOutAt)}
              faceVerified={Boolean(record.checkInPhotoPath || record.checkOutPhotoPath)}
              checkInPhoto={usersApi.resolvePhotoUrl(record.checkInPhotoPath ?? null)}
              checkOutPhoto={usersApi.resolvePhotoUrl(record.checkOutPhotoPath ?? null)}
              onOpenPhoto={(which) => {
                const photo =
                  which === 'check_in' ? record.checkInPhotoPath : record.checkOutPhotoPath;
                setOpened({
                  message: which === 'check_in' ? 'Check-in photo' : 'Check-out photo',
                  photo: usersApi.resolvePhotoUrl(photo ?? null),
                  time: clock(which === 'check_in' ? record.checkInAt : record.checkOutAt) ?? '',
                  latitude: which === 'check_in' ? record.checkInLat : record.checkOutLat,
                  longitude: which === 'check_in' ? record.checkInLng : record.checkOutLng,
                });
              }}
            />
          ))
        )}
      </ScrollView>
    </FaceHrPage>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  monthBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 0,
  },
});
