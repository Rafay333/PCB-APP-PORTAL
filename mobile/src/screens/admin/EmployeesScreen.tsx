import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { usersApi } from '../../api/usersApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { Loader } from '../../components/Loader';
import { Screen } from '../../components/Screen';
import { Role } from '../../types/api';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing, typography } from '../../theme';

const createSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  employeeId: z.string().min(2),
  department: z.string().min(1),
  designation: z.string().optional(),
  phone: z.string().optional(),
  role: z.enum(['EMPLOYEE', 'MANAGER', 'ADMIN']),
});

export function EmployeesScreen() {
  const actor = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState(actor?.department ?? '');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [formError, setFormError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ['users', 'list', search],
    queryFn: () => usersApi.list({ search: search || undefined, limit: 50 }),
  });

  const createMutation = useMutation({
    mutationFn: usersApi.create,
    onSuccess: async () => {
      setShowForm(false);
      setEmail('');
      setPassword('');
      setFullName('');
      setEmployeeId('');
      setDesignation('');
      setPhone('');
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      Alert.alert('Created', 'Employee added successfully.');
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const deactivateMutation = useMutation({
    mutationFn: usersApi.deactivate,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const onCreate = () => {
    const parsed = createSchema.safeParse({
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      employeeId: employeeId.trim(),
      department: department.trim(),
      designation: designation.trim() || undefined,
      phone: phone.trim() || undefined,
      role: actor?.role === 'MANAGER' ? 'EMPLOYEE' : role,
    });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message ?? 'Invalid form');
      return;
    }
    setFormError(null);
    createMutation.mutate(parsed.data);
  };

  if (listQuery.isLoading) {
    return <Loader message="Loading employees..." />;
  }

  if (listQuery.isError) {
    return (
      <Screen title="PCB Smart Employee" subtitle="Employees">
        <ErrorState
          message={getErrorMessage(listQuery.error)}
          onRetry={() => listQuery.refetch()}
        />
      </Screen>
    );
  }

  const items = listQuery.data?.items ?? [];

  return (
    <Screen title="PCB Smart Employee" subtitle="Employees">
      <Input
        label="Search"
        value={search}
        onChangeText={setSearch}
        placeholder="Name, email, or employee ID"
      />
      <Button
        title={showForm ? 'Hide form' : 'Add employee'}
        onPress={() => setShowForm((v) => !v)}
        style={styles.addBtn}
      />

      {showForm ? (
        <Card style={styles.card}>
          <Text style={styles.title}>New employee</Text>
          <Input label="Full name" value={fullName} onChangeText={setFullName} />
          <Input
            label="Email"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <Input label="Employee ID" value={employeeId} onChangeText={setEmployeeId} />
          <Input label="Password" secureTextEntry value={password} onChangeText={setPassword} />
          <Input label="Department" value={department} onChangeText={setDepartment} />
          <Input label="Designation" value={designation} onChangeText={setDesignation} />
          <Input label="Phone" value={phone} onChangeText={setPhone} />
          {actor?.role === 'ADMIN' ? (
            <View style={styles.roleRow}>
              {(['EMPLOYEE', 'MANAGER', 'ADMIN'] as Role[]).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setRole(r)}
                  style={[styles.roleChip, role === r ? styles.roleActive : null]}
                >
                  <Text style={role === r ? styles.roleTextActive : styles.roleText}>{r}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {formError ? <Text style={styles.error}>{formError}</Text> : null}
          <Button title="Create" onPress={onCreate} loading={createMutation.isPending} />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.title}>Directory ({listQuery.data?.total ?? 0})</Text>
        {items.length === 0 ? (
          <EmptyState title="No employees found" />
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.itemTitle}>
                {item.fullName} · {item.role}
              </Text>
              <Text style={styles.meta}>
                {item.employeeId} · {item.department ?? 'No department'}
              </Text>
              <Text style={styles.meta}>
                {item.email} · {item.isActive ? 'Active' : 'Inactive'}
              </Text>
              {item.isActive && item.id !== actor?.id ? (
                <Button
                  title="Deactivate"
                  variant="outline"
                  onPress={() =>
                    Alert.alert('Deactivate employee?', item.fullName, [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Deactivate',
                        style: 'destructive',
                        onPress: () => deactivateMutation.mutate(item.id),
                      },
                    ])
                  }
                  style={styles.deactivate}
                />
              ) : null}
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    marginBottom: spacing.md,
  },
  card: {
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  meta: {
    ...typography.bodySecondary,
  },
  item: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  itemTitle: {
    ...typography.body,
    fontWeight: '600',
  },
  deactivate: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  roleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  roleChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  roleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleText: {
    color: colors.text,
    fontSize: 12,
  },
  roleTextActive: {
    color: colors.textInverse,
    fontSize: 12,
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.sm,
  },
});
