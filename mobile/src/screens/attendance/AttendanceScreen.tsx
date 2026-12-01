import { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { attendanceApi } from '../../api/attendanceApi';
import { usersApi } from '../../api/usersApi';
import { EmployeePicker } from '../../components/faceHr/EmployeePicker';
import { FaceCaptureScreen } from '../../components/faceHr/FaceCaptureScreen';
import { getErrorMessage } from '../../api/client';
import {
  FaceHrActionBanner,
  FaceHrEmployeeCard,
  FaceHrHero,
  FaceHrInlineMessage,
  FaceHrNotice,
  FaceHrPage,
  FaceHrPrimaryButton,
  FaceHrSavedSheet,
  FaceHrSectionLabel,
  FaceHrStatusChip,
  FaceHrStepGuide,
  FaceHrTodayTimeline,
} from '../../components/faceHr/FaceHrUi';
import { Loader } from '../../components/Loader';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { useOfflineUiOnly } from '../../hooks/useOfflineUiOnly';
import { useAuthStore } from '../../store/authStore';
import { AttendanceRecord, User } from '../../types/api';
import { colors } from '../../theme';
import { formatDateTime } from '../../utils/date';
import { getAttendanceLocation } from '../../utils/location';

function canCaptureOthers(role?: string) {
  return role === 'ADMIN' || role === 'REGION_ADMIN' || role === 'MANAGER';
}

function savedMark(
  message: string,
  record: AttendanceRecord,
  photo: string | null,
  kind: 'in' | 'out',
) {
  const when = kind === 'in' ? record.checkInAt : record.checkOutAt;
  return {
    message,
    photo,
    matchPercent: record.faceScore == null ? null : Math.round(record.faceScore * 100),
    latitude: kind === 'in' ? record.checkInLat : record.checkOutLat,
    longitude: kind === 'in' ? record.checkInLng : record.checkOutLng,
    time: formatDateTime(when ?? new Date().toISOString()),
  };
}

export function AttendanceScreen() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const offlineUiOnly = useOfflineUiOnly();
  const queryClient = useQueryClient();
  const { refreshing, refresh } = useLiveRefresh();
  const managing = canCaptureOthers(user?.role);
  const [selected, setSelected] = useState<User | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const pendingPhoto = useRef<string | null>(null);
  const [saved, setSaved] = useState<{
    message: string;
    photo: string | null;
    matchPercent: number | null;
    latitude?: number | null;
    longitude?: number | null;
    time: string;
  } | null>(null);

  const [demoCheckedIn, setDemoCheckedIn] = useState(false);
  const [demoCheckedOut, setDemoCheckedOut] = useState(false);
  const [demoRows, setDemoRows] = useState<Array<{ type: 'check_in' | 'check_out'; when: string }>>(
    [],
  );
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'warning' | 'error';
  } | null>(null);
  const [banner, setBanner] = useState<{
    message: string;
    tone: 'info' | 'success' | 'warning' | 'error';
  } | null>(null);

  const subject = managing ? selected : user;
  const subjectId = subject?.id;

  const teamQuery = useQuery({
    queryKey: ['employees', 'face-attendance'],
    queryFn: () => usersApi.list({ role: 'EMPLOYEE', limit: 100 }),
    enabled: managing && !offlineUiOnly,
  });

  const todayQuery = useQuery({
    queryKey: ['attendance', 'today', subjectId],
    queryFn: () => attendanceApi.today(subjectId === user?.id ? undefined : subjectId),
    enabled: !offlineUiOnly && Boolean(subjectId),
    retry: false,
  });

  const checkInMutation = useMutation({
    mutationFn: async (photos: [string, string, string]) => {
      const coords = await getAttendanceLocation();
      return attendanceApi.checkIn({
        ...coords,
        photos,
        markedForUserId: subjectId && subjectId !== user?.id ? subjectId : undefined,
      });
    },
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setSaved(savedMark('Check-in saved.', record, pendingPhoto.current, 'in'));
    },
    onError: (error) => {
      const msg = getErrorMessage(error);
      setBanner({ message: msg, tone: 'error' });
      setNotice({ title: 'Check-in failed', message: msg, tone: 'error' });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: async (photos: [string, string, string]) => {
      const coords = await getAttendanceLocation();
      return attendanceApi.checkOut({
        ...coords,
        photos,
        markedForUserId: subjectId && subjectId !== user?.id ? subjectId : undefined,
      });
    },
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      setSaved(savedMark('Check-out saved.', record, pendingPhoto.current, 'out'));
    },
    onError: (error) => {
      const msg = getErrorMessage(error);
      setBanner({ message: msg, tone: 'error' });
      setNotice({ title: 'Check-out failed', message: msg, tone: 'error' });
    },
  });

  const todayRows = useMemo(() => {
    if (offlineUiOnly) return demoRows;
    const attendance = todayQuery.data?.attendance;
    const rows: Array<{ type: 'check_in' | 'check_out'; when: string }> = [];
    if (attendance?.checkInAt) {
      rows.push({ type: 'check_in', when: formatDateTime(attendance.checkInAt) });
    }
    if (attendance?.checkOutAt) {
      rows.push({ type: 'check_out', when: formatDateTime(attendance.checkOutAt) });
    }
    return rows;
  }, [demoRows, offlineUiOnly, todayQuery.data?.attendance]);

  const checkedIn = offlineUiOnly ? demoCheckedIn : Boolean(todayQuery.data?.checkedIn);
  const checkedOut = offlineUiOnly ? demoCheckedOut : Boolean(todayQuery.data?.checkedOut);
  const nextIsCheckOut = checkedIn && !checkedOut;
  const registered = Boolean(subject?.faceRegistered);
  const busy = checkInMutation.isPending || checkOutMutation.isPending;

  if (!offlineUiOnly && todayQuery.isLoading && !todayQuery.data) {
    return <Loader message="Loading attendance..." />;
  }

  const mark = () => {
    if (!subject) return;
    if (offlineUiOnly) {
      const when = formatDateTime(new Date().toISOString());
      if (nextIsCheckOut) {
        setDemoCheckedOut(true);
        setDemoRows((rows) => [...rows, { type: 'check_out', when }]);
        setNotice({ title: 'Attendance', message: 'Check-out saved (demo).', tone: 'success' });
        return;
      }
      setDemoCheckedIn(true);
      setDemoRows((rows) => [...rows, { type: 'check_in', when }]);
      setNotice({ title: 'Attendance', message: 'Check-in saved (demo).', tone: 'success' });
      return;
    }
    setCapturing(true);
  };

  const onCaptured = (photos: [string, string, string]) => {
    pendingPhoto.current = photos[0];
    setCapturing(false);
    if (nextIsCheckOut) checkOutMutation.mutate(photos);
    else checkInMutation.mutate(photos);
  };

  const reload = () =>
    void refresh(async () => {
      if (!selected) return;
      try {
        setSelected(await usersApi.getById(selected.id));
      } catch {
        setSelected(null);
      }
    });

  if (capturing) {
    return (
      <FaceCaptureScreen
        title="Face attendance"
        mode="attendance"
        onCancel={() => setCapturing(false)}
        onComplete={onCaptured}
      />
    );
  }

  return (
    <FaceHrPage
      title="Face attendance"
      onBack={() => navigation.goBack()}
      onRefresh={offlineUiOnly ? undefined : reload}
      refreshing={refreshing}
      bottom={
        registered && !checkedOut ? (
          <FaceHrPrimaryButton
            title={nextIsCheckOut ? 'Mark check out' : 'Mark check in'}
            icon={nextIsCheckOut ? 'log-out-outline' : 'scan-outline'}
            loading={busy}
            onPress={mark}
          />
        ) : undefined
      }
    >
      <StatusBar style="light" />
      <FaceHrSavedSheet
        visible={saved != null}
        message={saved?.message ?? ''}
        photoUri={saved?.photo}
        matchPercent={saved?.matchPercent}
        latitude={saved?.latitude}
        longitude={saved?.longitude}
        time={saved?.time}
        onClose={() => setSaved(null)}
      />
      <FaceHrNotice
        visible={notice != null}
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        tone={notice?.tone}
        onClose={() => setNotice(null)}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          offlineUiOnly ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={reload}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          )
        }
      >
        <FaceHrHero
          icon="happy-outline"
          title="Live face attendance"
          subtitle="Hold still. One photo is taken after a short countdown, then check-in or check-out is saved."
          colors={
            nextIsCheckOut
              ? (['#1D4ED8', '#1E3A8A', '#123B5D'] as const)
              : ([colors.primaryDark, '#0E7490', colors.deepGreen] as const)
          }
        />

        <View style={{ height: 16 }} />

        {managing ? (
          <Pressable onPress={() => setPickerOpen(true)} style={styles.pick}>
            <Text style={styles.pickLabel}>Employee</Text>
            <Text style={styles.pickValue}>{subject?.fullName ?? 'Choose an employee'}</Text>
          </Pressable>
        ) : null}

        <FaceHrEmployeeCard
          name={subject?.fullName ?? 'Employee'}
          role={subject?.designation || subject?.role}
          employeeId={subject?.employeeId}
          department={subject?.department}
          phone={subject?.phone}
          photoUri={
            subject?.faceRegistered
              ? usersApi.resolvePhotoUrl(subject.facePhotoPath ?? null)
              : usersApi.resolvePhotoUrl(subject?.profilePhoto ?? null)
          }
          badge={
            <FaceHrStatusChip
              label={registered ? 'Face registered' : 'Face not registered'}
              ok={registered}
            />
          }
        />

        {registered ? (
          <>
            <View style={{ height: 16 }} />
            <FaceHrActionBanner
              tone={nextIsCheckOut ? 'checkOut' : 'checkIn'}
              icon={nextIsCheckOut ? 'log-out-outline' : 'log-in-outline'}
              title={nextIsCheckOut ? 'Next: Check out' : 'Next: Check in'}
              subtitle="Hold still. One photo is taken automatically."
            />
            <View style={{ height: 18 }} />
            <FaceHrSectionLabel>{"Today's marks"}</FaceHrSectionLabel>
            <View style={{ height: 10 }} />
            <FaceHrTodayTimeline rows={todayRows} />
          </>
        ) : (
          <>
            <View style={{ height: 18 }} />
            <FaceHrStepGuide
              steps={[
                {
                  icon: 'scan-outline',
                  title: 'Register your face first',
                  body: 'Open Register Face and capture three clear photos.',
                },
                {
                  icon: 'timer-outline',
                  title: 'Then mark attendance',
                  body: 'Check in and check out appear here for the current day.',
                },
                {
                  icon: 'shield-checkmark-outline',
                  title: 'Verified on server',
                  body: 'When face recognition is enabled, each mark is verified automatically.',
                },
              ]}
            />
            <FaceHrInlineMessage message="Register this employee before marking attendance." />
          </>
        )}
        {banner ? <FaceHrInlineMessage message={banner.message} tone={banner.tone} /> : null}
      </ScrollView>
      <EmployeePicker
        visible={pickerOpen}
        employees={teamQuery.data?.items ?? []}
        onClose={() => setPickerOpen(false)}
        onSelect={setSelected}
      />
    </FaceHrPage>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  pick: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 12,
  },
  pickLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  pickValue: { marginTop: 4, fontSize: 16, fontWeight: '800', color: colors.primaryDark },
});
