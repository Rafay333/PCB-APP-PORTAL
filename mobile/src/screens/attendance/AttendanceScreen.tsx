import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { attendanceApi } from '../../api/attendanceApi';
import { getErrorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Loader } from '../../components/Loader';
import { Screen } from '../../components/Screen';
import { colors, spacing, typography } from '../../theme';
import { formatDate, formatDateTime } from '../../utils/date';

export function AttendanceScreen() {
  const now = new Date();
  const [year] = useState(now.getFullYear());
  const [month] = useState(now.getMonth() + 1);
  const queryClient = useQueryClient();

  const todayQuery = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: attendanceApi.today,
  });

  const monthlyQuery = useQuery({
    queryKey: ['attendance', 'monthly', year, month],
    queryFn: () => attendanceApi.monthly(year, month),
  });

  const checkInMutation = useMutation({
    mutationFn: () => attendanceApi.checkIn(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceApi.checkOut(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (error) => Alert.alert('Error', getErrorMessage(error)),
  });

  const summaryText = useMemo(() => {
    const s = monthlyQuery.data?.summary;
    if (!s) return '';
    return `Present ${s.present} · Half-day ${s.halfDay} · Leave ${s.onLeave} · Absent ${s.absent}`;
  }, [monthlyQuery.data?.summary]);

  if (todayQuery.isLoading || monthlyQuery.isLoading) {
    return <Loader message="Loading attendance..." />;
  }

  if (todayQuery.isError || monthlyQuery.isError) {
    return (
      <Screen title="PCB Smart Employee" subtitle="Attendance">
        <ErrorState
          message={getErrorMessage(todayQuery.error || monthlyQuery.error)}
          onRetry={() => {
            todayQuery.refetch();
            monthlyQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const records = monthlyQuery.data?.records ?? [];

  return (
    <Screen title="PCB Smart Employee" subtitle="Attendance">
      <Card style={styles.card}>
        <Text style={styles.title}>Today</Text>
        <Text style={styles.meta}>
          {todayQuery.data?.checkedIn ? 'Checked in' : 'Not checked in'}
          {todayQuery.data?.checkedOut ? ' · Checked out' : ''}
        </Text>
        <View style={styles.row}>
          <Button
            title="Check in"
            onPress={() => checkInMutation.mutate()}
            loading={checkInMutation.isPending}
            disabled={Boolean(todayQuery.data?.checkedIn)}
            style={styles.btn}
          />
          <Button
            title="Check out"
            variant="outline"
            onPress={() => checkOutMutation.mutate()}
            loading={checkOutMutation.isPending}
            disabled={!todayQuery.data?.checkedIn || Boolean(todayQuery.data?.checkedOut)}
            style={styles.btn}
          />
        </View>
      </Card>

      <Card>
        <Text style={styles.title}>
          {year}-{String(month).padStart(2, '0')} summary
        </Text>
        <Text style={styles.meta}>{summaryText}</Text>

        {records.length === 0 ? (
          <EmptyState title="No attendance records this month" />
        ) : (
          records.map((record) => (
            <View key={record.id} style={styles.record}>
              <Text style={styles.recordDate}>{formatDate(record.date)}</Text>
              <Text style={styles.meta}>Status: {record.status}</Text>
              <Text style={styles.meta}>
                In: {record.checkInAt ? formatDateTime(record.checkInAt) : '—'}
              </Text>
              <Text style={styles.meta}>
                Out: {record.checkOutAt ? formatDateTime(record.checkOutAt) : '—'}
              </Text>
            </View>
          ))
        )}
      </Card>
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
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  btn: {
    flex: 1,
  },
  record: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  recordDate: {
    ...typography.body,
    fontWeight: '600',
  },
});
