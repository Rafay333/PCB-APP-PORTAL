import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { attendanceApi } from '../../api/attendanceApi';
import { leaveApi } from '../../api/leaveApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Loader } from '../../components/Loader';
import { Screen } from '../../components/Screen';
import { useAuthStore } from '../../store/authStore';
import { colors, spacing, typography } from '../../theme';
import { formatDateTime } from '../../utils/date';

export function HomeScreen() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const todayQuery = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: attendanceApi.today,
  });

  const balanceQuery = useQuery({
    queryKey: ['leave', 'balance'],
    queryFn: leaveApi.balance,
  });

  const recentLeaveQuery = useQuery({
    queryKey: ['leave', 'my'],
    queryFn: () => leaveApi.myRequests(),
  });

  const checkInMutation = useMutation({
    mutationFn: () => attendanceApi.checkIn(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      Alert.alert('Checked in', 'Have a productive day.');
    },
    onError: (error) => Alert.alert('Check-in failed', getErrorMessage(error)),
  });

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceApi.checkOut(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
      Alert.alert('Checked out', 'See you tomorrow.');
    },
    onError: (error) => Alert.alert('Check-out failed', getErrorMessage(error)),
  });

  if (todayQuery.isLoading || balanceQuery.isLoading) {
    return <Loader message="Loading dashboard..." />;
  }

  if (todayQuery.isError) {
    return (
      <Screen title="PCB Smart Employee" subtitle="Home">
        <ErrorState
          message={getErrorMessage(todayQuery.error)}
          onRetry={() => todayQuery.refetch()}
        />
      </Screen>
    );
  }

  const today = todayQuery.data;
  const balances = balanceQuery.data ?? [];
  const recent = recentLeaveQuery.data?.items.slice(0, 3) ?? [];

  return (
    <Screen title="PCB Smart Employee" subtitle={`Welcome, ${user?.fullName ?? 'Employee'}`}>
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>{"Today's attendance"}</Text>
        <Text style={styles.meta}>
          Status:{' '}
          {today?.attendance?.status ??
            (today?.checkedIn ? 'IN PROGRESS' : 'Not checked in')}
        </Text>
        <Text style={styles.meta}>
          Check-in:{' '}
          {today?.attendance?.checkInAt
            ? formatDateTime(today.attendance.checkInAt)
            : '—'}
        </Text>
        <Text style={styles.meta}>
          Check-out:{' '}
          {today?.attendance?.checkOutAt
            ? formatDateTime(today.attendance.checkOutAt)
            : '—'}
        </Text>

        <View style={styles.actions}>
          <Button
            title="Check in"
            onPress={() => checkInMutation.mutate()}
            loading={checkInMutation.isPending}
            disabled={Boolean(today?.checkedIn)}
            style={styles.actionBtn}
          />
          <Button
            title="Check out"
            variant="secondary"
            onPress={() => checkOutMutation.mutate()}
            loading={checkOutMutation.isPending}
            disabled={!today?.checkedIn || Boolean(today?.checkedOut)}
            style={styles.actionBtn}
          />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Leave balance</Text>
        {balances.length === 0 ? (
          <EmptyState title="No leave balances" />
        ) : (
          balances.map((b) => (
            <View key={b.id} style={styles.balanceRow}>
              <Text style={styles.balanceLabel}>{b.leaveType}</Text>
              <Text style={styles.balanceValue}>
                {b.remaining}/{b.total} left
              </Text>
            </View>
          ))
        )}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Recent leave activity</Text>
        {recent.length === 0 ? (
          <EmptyState title="No recent leave requests" />
        ) : (
          recent.map((item) => (
            <View key={item.id} style={styles.activityRow}>
              <Text style={styles.balanceLabel}>
                {item.leaveType} · {item.status}
              </Text>
              <Text style={styles.meta}>
                {item.days} day(s) · {item.reason}
              </Text>
            </View>
          ))
        )}
      </Card>

      <Button title="Sign out" variant="danger" onPress={() => logout()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  meta: {
    ...typography.bodySecondary,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionBtn: {
    flex: 1,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  balanceLabel: {
    ...typography.body,
  },
  balanceValue: {
    ...typography.bodySecondary,
  },
  activityRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
