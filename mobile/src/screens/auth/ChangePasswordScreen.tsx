import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { z } from 'zod';
import { authApi } from '../../api/authApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Screen } from '../../components/Screen';
import { ProfileStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Must contain a letter')
      .regex(/[0-9]/, 'Must contain a number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type Props = NativeStackScreenProps<ProfileStackParamList, 'ChangePassword'>;

export function ChangePasswordScreen({ navigation }: Props) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    const parsed = schema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        currentPassword: fieldErrors.currentPassword?.[0],
        newPassword: fieldErrors.newPassword?.[0],
        confirmPassword: fieldErrors.confirmPassword?.[0],
      });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await authApi.changePassword(parsed.data.currentPassword, parsed.data.newPassword);
      Alert.alert('Success', 'Password changed. Please sign in again if prompted.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="PCB Smart Employee" subtitle="Change password">
      <Text style={styles.hint}>Use a strong password with letters and numbers.</Text>
      <Input
        label="Current password"
        secureTextEntry
        value={currentPassword}
        onChangeText={setCurrentPassword}
        error={errors.currentPassword}
      />
      <Input
        label="New password"
        secureTextEntry
        value={newPassword}
        onChangeText={setNewPassword}
        error={errors.newPassword}
      />
      <Input
        label="Confirm new password"
        secureTextEntry
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        error={errors.confirmPassword}
      />
      <Button title="Update password" onPress={onSubmit} loading={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: {
    ...typography.bodySecondary,
    marginBottom: spacing.md,
    color: colors.textSecondary,
  },
});
