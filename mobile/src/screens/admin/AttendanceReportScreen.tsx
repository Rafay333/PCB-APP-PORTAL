import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import { attendanceApi } from '../../api/attendanceApi';
import { getErrorMessage } from '../../api/client';
import { Card } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Input } from '../../components/Input';
import { Loader } from '../../components/Loader';
import { Screen } from '../../components/Screen';
import { colors, spacing, typography } from '../../theme';
import { formatDate } from '../../utils/date';

export function AttendanceReportScreen() {
  const now = new Date();
  const [year, setYear] = useState(String(now.getFullYear()));
  const [month, setMonth] = useState(String(now.getMonth() + 1));

  const reportQuery = useQuery({
    queryKey: ['attendance', 'report', year, month],
    queryFn: () => attendanceApi.report(Number(year), Number(month)),
  });

  if (reportQuery.isLoading) {
    return <Loader message="Loading report..." />;
  }

  if (reportQuery.isError) {
    return (
      <Screen title="PCB Smart Employee" subtitle="Attendance report">
        <ErrorState
          message={getErrorMessage(reportQuery.error)}
          onRetry={() => reportQuery.refetch()}
        />
      </Screen>
    );
  }

  const items = reportQuery.data?.items ?? [];
  const summary = reportQuery.data?.summary ?? {};

  return (
    <Screen title="PCB Smart Employee" subtitle="Attendance report">
      <View style={styles.filters}>
        <View style={styles.filterItem}>
          <Input label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
        </View>
        <View style={styles.filterItem}>
          <Input label="Month" value={month} onChangeText={setMonth} keyboardType="number-pad" />
        </View>
      </View>

      <Card style={styles.card}>
        <Text style={styles.title}>Summary</Text>
        {Object.keys(summary).length === 0 ? (
          <Text style={styles.meta}>No data</Text>
        ) : (
          Object.entries(summary).map(([status, count]) => (
            <Text key={status} style={styles.meta}>
              {status}: {count}
            </Text>
          ))
        )}
      </Card>

      <Card>
        <Text style={styles.title}>Records</Text>
        {items.length === 0 ? (
          <EmptyState title="No attendance records for this period" />
        ) : (
          items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.itemTitle}>
                {item.user?.fullName ?? item.userId} · {item.status}
              </Text>
              <Text style={styles.meta}>
                {formatDate(item.date)} · {item.user?.department ?? '—'}
              </Text>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  filterItem: {
    flex: 1,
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
});
