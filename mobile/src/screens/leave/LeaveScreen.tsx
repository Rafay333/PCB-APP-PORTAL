import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';
import { leaveApi } from '../../api/leaveApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { Loader } from '../../components/Loader';
import { Screen } from '../../components/Screen';
import { LeaveType } from '../../types/api';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing, typography } from '../../theme';
import { formatDate, toDateInput } from '../../utils/date';

const applySchema = z.object({
  leaveType: z.enum(['ANNUAL', 'SICK', 'CASUAL']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().min(3, 'Reason is required'),
});

const leaveTypes: LeaveType[] = ['ANNUAL', 'SICK', 'CASUAL'];

export function LeaveScreen() {
  const role = useAuthStore((s) => s.user?.role);
  const queryClient = useQueryClient();
  const [leaveType, setLeaveType] = useState<LeaveType>('ANNUAL');
  const [startDate, setStartDate] = useState(toDateInput());
  const [endDate, setEndDate] = useState(toDateInput());
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const myQuery = useQuery({
    queryKey: ['leave', 'my'],
    queryFn: () => leaveApi.myRequests(),
  });

  const balanceQuery = useQuery({
    queryKey: ['leave', 'balance'],
    queryFn: leaveApi.balance,
  });

  const pendingQuery = useQuery({
    queryKey: ['leave', 'pending'],
    queryFn: leaveApi.pending,
    enabled: role === 'ADMIN' || role === 'MANAGER',
  });

  const applyMutation = useMutation({
    mutationFn: leaveApi.apply,
    onSuccess: async () => {
      setReason('');
      await queryClient.invalidateQueries({ queryKey: ['leave'] });
      Alert.alert('Submitted', 'Leave request sent for approval.');
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const cancelMutation = useMutation({
    mutationFn: leaveApi.cancel,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'APPROVED' | 'REJECTED';
    }) => leaveApi.review(id, status),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['leave'] });
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const onApply = () => {
    const parsed = applySchema.safeParse({ leaveType, startDate, endDate, reason: reason.trim() });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message ?? 'Invalid form');
      return;
    }
    setFormError(null);
    applyMutation.mutate(parsed.data);
  };

  if (myQuery.isLoading || balanceQuery.isLoading) {
    return <Loader message="Loading leave..." />;
  }

  if (myQuery.isError) {
    return (
      <Screen title="PCB Smart Employee" subtitle="Leave">
        <ErrorState message={getErrorMessage(myQuery.error)} onRetry={() => myQuery.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen title="PCB Smart Employee" subtitle="Leave management">
      <Card style={styles.card}>
        <Text style={styles.title}>Apply for leave</Text>
        <View style={styles.typeRow}>
          {leaveTypes.map((type) => (
            <Pressable
              key={type}
              onPress={() => setLeaveType(type)}
              style={[styles.chip, leaveType === type ? styles.chipActive : null]}
            >
              <Text style={[styles.chipText, leaveType === type ? styles.chipTextActive : null]}>
                {type}
              </Text>
            </Pressable>
          ))}
        </View>
        <Input label="Start date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <Input label="End date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <Input
          label="Reason"
          value={reason}
          onChangeText={setReason}
          multiline
          style={styles.reason}
        />
        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        <Button title="Submit request" onPress={onApply} loading={applyMutation.isPending} />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>Balance</Text>
        {(balanceQuery.data ?? []).map((b) => (
          <Text key={b.id} style={styles.meta}>
            {b.leaveType}: {b.remaining}/{b.total} remaining
          </Text>
        ))}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.title}>My requests</Text>
        {(myQuery.data?.items ?? []).length === 0 ? (
          <EmptyState title="No leave requests yet" />
        ) : (
          myQuery.data?.items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.itemTitle}>
                {item.leaveType} · {item.status}
              </Text>
              <Text style={styles.meta}>
                {formatDate(item.startDate)} → {formatDate(item.endDate)} ({item.days}d)
              </Text>
              <Text style={styles.meta}>{item.reason}</Text>
              {item.status === 'PENDING' ? (
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => cancelMutation.mutate(item.id)}
                  loading={cancelMutation.isPending}
                  style={styles.cancelBtn}
                />
              ) : null}
            </View>
          ))
        )}
      </Card>

      {(role === 'ADMIN' || role === 'MANAGER') && (
        <Card>
          <Text style={styles.title}>Pending approvals</Text>
          {pendingQuery.isLoading ? (
            <Text style={styles.meta}>Loading...</Text>
          ) : (pendingQuery.data?.items ?? []).length === 0 ? (
            <EmptyState title="No pending requests" />
          ) : (
            pendingQuery.data?.items.map((item) => (
              <View key={item.id} style={styles.item}>
                <Text style={styles.itemTitle}>
                  {item.user?.fullName ?? 'Employee'} · {item.leaveType}
                </Text>
                <Text style={styles.meta}>
                  {formatDate(item.startDate)} → {formatDate(item.endDate)}
                </Text>
                <Text style={styles.meta}>{item.reason}</Text>
                <View style={styles.row}>
                  <Button
                    title="Approve"
                    onPress={() => reviewMutation.mutate({ id: item.id, status: 'APPROVED' })}
                    style={styles.btn}
                  />
                  <Button
                    title="Reject"
                    variant="danger"
                    onPress={() => reviewMutation.mutate({ id: item.id, status: 'REJECTED' })}
                    style={styles.btn}
                  />
                </View>
              </View>
            ))
          )}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  meta: {
    ...typography.bodySecondary,
    marginBottom: 4,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.caption,
    color: colors.text,
  },
  chipTextActive: {
    color: colors.textInverse,
  },
  reason: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.sm,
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
  cancelBtn: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  btn: {
    flex: 1,
  },
});
