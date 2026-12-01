import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { EmployeePicker } from '../../components/faceHr/EmployeePicker';
import { FaceCaptureScreen } from '../../components/faceHr/FaceCaptureScreen';
import {
  FaceHrEmployeeCard,
  FaceHrHero,
  FaceHrInlineMessage,
  FaceHrNotice,
  FaceHrPage,
  FaceHrPrimaryButton,
  FaceHrSectionLabel,
  FaceHrStatusChip,
  FaceHrStepGuide,
} from '../../components/faceHr/FaceHrUi';
import { useLiveRefresh } from '../../hooks/useLiveRefresh';
import { useOfflineUiOnly } from '../../hooks/useOfflineUiOnly';
import { faceApi } from '../../features/face/faceApi';
import { usersApi } from '../../api/usersApi';
import { getErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { User } from '../../types/api';
import { colors } from '../../theme';
import { formatDateTime } from '../../utils/date';

function canCaptureOthers(role?: string) {
  return role === 'ADMIN' || role === 'REGION_ADMIN' || role === 'MANAGER';
}

export function RegisterFaceScreen() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const offlineUiOnly = useOfflineUiOnly();
  const queryClient = useQueryClient();
  const { refreshing, refresh } = useLiveRefresh();
  const managing = canCaptureOthers(user?.role);
  const [selected, setSelected] = useState<User | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<'info' | 'success' | 'warning' | 'error'>('info');
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'warning' | 'error';
  } | null>(null);

  const teamQuery = useQuery({
    queryKey: ['employees', 'face-register'],
    queryFn: () => usersApi.list({ role: 'EMPLOYEE', limit: 100 }),
    enabled: managing && !offlineUiOnly,
  });

  const subject = managing ? selected : user;
  const registered = Boolean(subject?.faceRegistered);

  const savePhotos = async (photos: [string, string, string]) => {
    setCapturing(false);
    if (!subject) return;
    setSaving(true);
    setMessage('Registering face (3 photos)...');
    setMessageTone('info');
    try {
      if (offlineUiOnly) {
        setMessage('Demo mode: 3 photos captured.');
        if (subject.id === user?.id && user) {
          setUser({ ...user, faceRegistered: true, faceRegisteredAt: new Date().toISOString() });
        }
        return;
      }
      const result = await faceApi.register(
        photos,
        subject.id === user?.id ? undefined : subject.id,
      );
      if (subject.id === user?.id) setUser(result.user);
      else setSelected(result.user);
      await queryClient.invalidateQueries({ queryKey: ['employees', 'face-register'] });
      setMessage('Face enrolled. Attendance can use this template.');
      setMessageTone('success');
      setNotice({
        title: 'Face registration',
        message: 'Face registration saved.',
        tone: 'success',
      });
    } catch (error) {
      const msg = getErrorMessage(error);
      setMessage(msg);
      setMessageTone('error');
      setNotice({ title: 'Face registration', message: msg, tone: 'error' });
    } finally {
      setSaving(false);
    }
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
        title="Face registration"
        mode="register"
        onCancel={() => setCapturing(false)}
        onComplete={(photos) => void savePhotos(photos)}
      />
    );
  }

  return (
    <FaceHrPage
      title="Register face"
      onBack={() => navigation.goBack()}
      onRefresh={offlineUiOnly ? undefined : reload}
      refreshing={refreshing}
      bottom={
        subject ? (
          <FaceHrPrimaryButton
            title={registered ? 'Update face' : 'Register face'}
            icon="scan-outline"
            loading={saving}
            onPress={() => setCapturing(true)}
          />
        ) : undefined
      }
    >
      <StatusBar style="light" />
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
          icon="scan-outline"
          title="Face enrollment"
          subtitle="The camera takes 3 photos on its own. Hold steady while the scan line moves."
        />

        <View style={{ height: 16 }} />

        {managing ? (
          <Pressable onPress={() => setPickerOpen(true)} style={styles.pick}>
            <Text style={styles.pickLabel}>Employee</Text>
            <Text style={styles.pickValue}>{subject?.fullName ?? 'Choose an employee'}</Text>
          </Pressable>
        ) : null}

        {subject ? (
          <FaceHrEmployeeCard
            name={subject.fullName}
            role={subject.designation || subject.role}
            employeeId={subject.employeeId}
            department={subject.department}
            phone={subject.phone}
            photoUri={
              subject.faceRegistered
                ? usersApi.resolvePhotoUrl(subject.facePhotoPath ?? null)
                : usersApi.resolvePhotoUrl(subject.profilePhoto)
            }
            badge={
              <FaceHrStatusChip
                label={registered ? 'Face registered' : 'Not enrolled yet'}
                ok={registered}
              />
            }
            footer={
              registered && subject.faceRegisteredAt ? (
                <Text style={styles.enrolledAt}>
                  Enrolled · {formatDateTime(subject.faceRegisteredAt)}
                </Text>
              ) : null
            }
          />
        ) : (
          <Text style={styles.hint}>Choose an employee, then the camera captures 3 photos.</Text>
        )}

        {!registered && subject ? (
          <>
            <View style={{ height: 18 }} />
            <FaceHrSectionLabel>How it works</FaceHrSectionLabel>
            <View style={{ height: 10 }} />
            <FaceHrStepGuide
              steps={[
                {
                  icon: 'sunny-outline',
                  title: 'Stand in brighter light',
                  body: 'Face should fill the oval. No extra poses.',
                },
                {
                  icon: 'timer-outline',
                  title: 'Countdown takes the photo',
                  body: 'A 3-second count runs three times. You do not tap the shutter.',
                },
                {
                  icon: 'scan-outline',
                  title: 'Scan line stays on the face',
                  body: 'The green flash means that photo was saved.',
                },
              ]}
            />
          </>
        ) : null}

        {message ? <FaceHrInlineMessage message={message} tone={messageTone} /> : null}
      </ScrollView>
      <EmployeePicker
        visible={pickerOpen}
        employees={teamQuery.data?.items ?? []}
        onClose={() => setPickerOpen(false)}
        onSelect={(employee) => {
          setSelected(employee);
          setMessage(null);
        }}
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
  hint: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
  enrolledAt: {
    fontSize: 12.5,
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
