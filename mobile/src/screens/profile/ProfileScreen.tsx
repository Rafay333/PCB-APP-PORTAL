import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Image, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { z } from 'zod';
import { usersApi } from '../../api/usersApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Screen } from '../../components/Screen';
import { ProfileStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing, typography } from '../../theme';

const profileSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  phone: z.string().min(7).max(20).optional().or(z.literal('')),
  department: z.string().optional(),
  designation: z.string().optional(),
});

type Props = NativeStackScreenProps<ProfileStackParamList, 'ProfileHome'>;

export function ProfileScreen({ navigation }: Props) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [designation, setDesignation] = useState(user?.designation ?? '');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const updateMutation = useMutation({
    mutationFn: usersApi.updateMe,
    onSuccess: (updated) => {
      setUser(updated);
      Alert.alert('Saved', 'Profile updated successfully.');
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const photoMutation = useMutation({
    mutationFn: ({ uri, name, type }: { uri: string; name: string; type: string }) =>
      usersApi.uploadPhoto(uri, name, type),
    onSuccess: (updated) => {
      setUser(updated);
      Alert.alert('Updated', 'Profile photo uploaded.');
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const onSave = () => {
    const parsed = profileSchema.safeParse({
      fullName: fullName.trim(),
      phone: phone.trim(),
      department: department.trim(),
      designation: designation.trim(),
    });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        fullName: fieldErrors.fullName?.[0],
        phone: fieldErrors.phone?.[0],
      });
      return;
    }
    setErrors({});
    updateMutation.mutate({
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
      department: parsed.data.department || null,
      designation: parsed.data.designation || null,
    });
  };

  const onPickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to upload a profile photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    const asset = result.assets[0];
    photoMutation.mutate({
      uri: asset.uri,
      name: asset.fileName ?? 'profile.jpg',
      type: asset.mimeType ?? 'image/jpeg',
    });
  };

  const photoUrl = usersApi.resolvePhotoUrl(user?.profilePhoto ?? null);

  return (
    <Screen title="PCB Smart Employee" subtitle="Profile">
      <Card style={styles.card}>
        <View style={styles.photoRow}>
          {photoUrl ? (
            <Image source={{ uri: photoUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarText}>{user?.fullName?.charAt(0) ?? 'P'}</Text>
            </View>
          )}
          <View style={styles.photoMeta}>
            <Text style={styles.name}>{user?.fullName}</Text>
            <Text style={styles.meta}>{user?.employeeId}</Text>
            <Text style={styles.meta}>{user?.role}</Text>
            <Button
              title="Upload photo"
              variant="outline"
              onPress={onPickPhoto}
              loading={photoMutation.isPending}
              style={styles.photoBtn}
            />
          </View>
        </View>
      </Card>

      <Card style={styles.card}>
        <Input
          label="Full name"
          value={fullName}
          onChangeText={setFullName}
          error={errors.fullName}
        />
        <Input label="Email" value={user?.email ?? ''} editable={false} />
        <Input label="Employee ID" value={user?.employeeId ?? ''} editable={false} />
        <Input label="Phone" value={phone} onChangeText={setPhone} error={errors.phone} />
        <Input label="Department" value={department} onChangeText={setDepartment} />
        <Input label="Designation" value={designation} onChangeText={setDesignation} />
        <Button title="Save profile" onPress={onSave} loading={updateMutation.isPending} />
      </Card>

      <Button
        title="Change password"
        variant="outline"
        onPress={() => navigation.navigate('ChangePassword')}
        style={styles.secondary}
      />
      <Button title="Sign out" variant="danger" onPress={() => logout()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  photoRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primaryLight,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.h1,
    color: colors.primary,
  },
  photoMeta: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    ...typography.h3,
  },
  meta: {
    ...typography.bodySecondary,
  },
  photoBtn: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  secondary: {
    marginBottom: spacing.sm,
  },
});
