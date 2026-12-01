import { ComponentProps, ReactNode } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../../theme';
import { RefreshGlyph } from '../RefreshGlyph';

type IonName = ComponentProps<typeof Ionicons>['name'];

export const faceHr = {
  accent: colors.primary,
  accentDeep: colors.primaryDark,
  accentSoft: colors.primaryLight,
  accentLine: '#99D6B8',
  ink: colors.text,
  muted: colors.textSecondary,
  panel: '#F5F8FA',
  successSoft: '#ECFDF5',
  warningSoft: '#FFFBEB',
  border: '#E2E8F0',
} as const;

const softShadow = {
  shadowColor: '#0B3B2A',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;

export function FaceHrHero({
  icon,
  title,
  subtitle,
  colors: gradient = [colors.primaryDark, colors.primary, colors.deepGreen] as const,
}: {
  icon: IonName;
  title: string;
  subtitle: string;
  colors?: readonly [string, string, ...string[]];
}) {
  return (
    <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={styles.heroIcon}>
        <Ionicons name={icon} size={28} color="#FFFFFF" />
      </View>
      <View style={styles.heroBody}>
        <Text style={styles.heroTitle}>{title}</Text>
        <Text style={styles.heroSubtitle}>{subtitle}</Text>
      </View>
    </LinearGradient>
  );
}

export function FaceHrSectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function FaceHrStatusChip({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View
      style={[
        styles.chip,
        { backgroundColor: ok ? faceHr.successSoft : faceHr.warningSoft },
        { borderColor: ok ? '#A7F3D0' : '#FDE68A' },
      ]}
    >
      <Ionicons
        name={ok ? 'checkmark-circle' : 'information-circle'}
        size={15}
        color={ok ? '#15803D' : '#B45309'}
      />
      <Text style={[styles.chipText, { color: ok ? '#15803D' : '#B45309' }]}>{label}</Text>
    </View>
  );
}

export function FaceHrMetaRow({
  icon,
  label,
  value,
}: {
  icon: IonName;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={17} color={faceHr.accent} />
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

export function FaceHrEmployeeCard({
  name,
  role,
  employeeId,
  department,
  phone,
  photoUri,
  badge,
  footer,
}: {
  name: string;
  role?: string | null;
  employeeId?: string | null;
  department?: string | null;
  phone?: string | null;
  photoUri?: string | null;
  badge?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <View style={styles.workerCard}>
      <LinearGradient
        colors={[colors.primary, '#1688D4']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.workerStripe}
      />
      <View style={styles.workerPad}>
        <View style={styles.workerTop}>
          {photoUri ? (
            <Image key={photoUri} source={{ uri: photoUri }} style={styles.workerPhoto} />
          ) : (
            <View style={styles.workerPhotoFallback}>
              <Ionicons name="person" size={34} color={faceHr.accent} />
            </View>
          )}
          <View style={styles.workerInfo}>
            <Text style={styles.workerName}>{name || 'Employee'}</Text>
            {role ? <Text style={styles.workerRole}>{role}</Text> : null}
            {badge ? <View style={{ marginTop: 8 }}>{badge}</View> : null}
          </View>
        </View>

        <View style={styles.metaPanel}>
          {employeeId ? (
            <FaceHrMetaRow icon="id-card-outline" label="Emp ID" value={employeeId} />
          ) : null}
          {department ? (
            <View style={{ marginTop: employeeId ? 10 : 0 }}>
              <FaceHrMetaRow icon="business-outline" label="Dept" value={department} />
            </View>
          ) : null}
          {phone ? (
            <View style={{ marginTop: employeeId || department ? 10 : 0 }}>
              <FaceHrMetaRow icon="call-outline" label="Phone" value={phone} />
            </View>
          ) : null}
        </View>
        {footer ? <View style={{ marginTop: 12 }}>{footer}</View> : null}
      </View>
    </View>
  );
}

export function FaceHrStepGuide({
  steps,
}: {
  steps: Array<{ icon: IonName; title: string; body: string }>;
}) {
  return (
    <View style={styles.guide}>
      {steps.map((step, i) => (
        <View key={step.title} style={styles.guideRow}>
          <View style={styles.guideRail}>
            <View style={styles.guideIcon}>
              <Ionicons name={step.icon} size={18} color={faceHr.accent} />
            </View>
            {i < steps.length - 1 ? <View style={styles.guideLine} /> : null}
          </View>
          <View style={[styles.guideCopy, i < steps.length - 1 && { marginBottom: 10 }]}>
            <Text style={styles.guideTitle}>{step.title}</Text>
            <Text style={styles.guideBody}>{step.body}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function FaceHrActionBanner({
  title,
  subtitle,
  icon,
  tone = 'checkIn',
}: {
  title: string;
  subtitle: string;
  icon: IonName;
  tone?: 'checkIn' | 'checkOut';
}) {
  const gradient =
    tone === 'checkOut'
      ? (['#1D4ED8', '#312E81'] as const)
      : ([colors.primaryDark, '#0E7490'] as const);
  return (
    <LinearGradient colors={[...gradient]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.actionBanner}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={22} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
    </LinearGradient>
  );
}

export function FaceHrTodayTimeline({
  rows,
}: {
  rows: Array<{ type: 'check_in' | 'check_out'; when: string }>;
}) {
  if (rows.length === 0) {
    return (
      <View style={styles.emptyTimeline}>
        <View style={styles.emptyIcon}>
          <Ionicons name="calendar-outline" size={20} color={faceHr.muted} />
        </View>
        <Text style={styles.emptyText}>No marks yet today. Capture will create the first one.</Text>
      </View>
    );
  }

  return (
    <View style={styles.timeline}>
      {rows.map((row, i) => {
        const checkout = row.type === 'check_out';
        const color = checkout ? '#1D4ED8' : colors.primary;
        const last = i === rows.length - 1;
        return (
          <View key={`${row.type}-${row.when}-${i}`} style={[styles.timelineRow, !last && { marginBottom: 12 }]}>
            <View style={styles.timelineRail}>
              <View style={[styles.timelineIcon, { backgroundColor: `${color}1F` }]}>
                <Ionicons name={checkout ? 'log-out-outline' : 'log-in-outline'} size={18} color={color} />
              </View>
              {!last ? <View style={styles.timelineLine} /> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.timelineTitle}>{checkout ? 'Check out' : 'Check in'}</Text>
              <Text style={styles.timelineWhen}>{row.when}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function FaceHrDaySummary({
  present,
  checkedIn,
  checkedOut,
}: {
  present: number;
  checkedIn: number;
  checkedOut: number;
}) {
  return (
    <View style={styles.summary}>
      <SummaryStat label="Present" value={present} icon="people" color={colors.success} />
      <View style={styles.summaryDivider} />
      <SummaryStat label="Check in" value={checkedIn} icon="log-in-outline" color={colors.primary} />
      <View style={styles.summaryDivider} />
      <SummaryStat label="Check out" value={checkedOut} icon="log-out-outline" color="#1D4ED8" />
    </View>
  );
}

function SummaryStat({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: IonName;
  color: string;
}) {
  return (
    <View style={styles.summaryStat}>
      <View style={[styles.summaryIcon, { backgroundColor: `${color}1F` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

export function FaceHrLogDayCard({
  dateLabel,
  status,
  checkIn,
  checkOut,
  faceVerified,
  checkInPhoto,
  checkOutPhoto,
  onOpenPhoto,
}: {
  dateLabel: string;
  status: string;
  checkIn?: string | null;
  checkOut?: string | null;
  faceVerified?: boolean;
  checkInPhoto?: string | null;
  checkOutPhoto?: string | null;
  onOpenPhoto?: (which: 'check_in' | 'check_out') => void;
}) {
  return (
    <View style={styles.logCard}>
      <LinearGradient
        colors={[colors.primary, '#1688D4']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.logStripe}
      />
      <View style={styles.logPad}>
        <View style={styles.logHeader}>
          <View style={styles.logAvatar}>
            <MaterialCommunityIcons name="calendar-month" size={26} color={faceHr.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.logDate}>{dateLabel}</Text>
            <Text style={styles.logStatus}>
              {faceVerified ? 'Face verified · ' : ''}
              Status · {status}
            </Text>
          </View>
        </View>
        <View style={styles.markRow}>
          <MarkTile title="Check in" time={checkIn} />
          <MarkTile title="Check out" time={checkOut} />
        </View>
        {checkInPhoto || checkOutPhoto ? (
          <View style={styles.logPhotos}>
            {checkInPhoto ? (
              <Pressable onPress={() => onOpenPhoto?.('check_in')} style={styles.logPhotoBtn}>
                <Image source={{ uri: checkInPhoto }} style={styles.logPhoto} />
                <Text style={styles.logPhotoLabel}>Check in</Text>
              </Pressable>
            ) : null}
            {checkOutPhoto ? (
              <Pressable onPress={() => onOpenPhoto?.('check_out')} style={styles.logPhotoBtn}>
                <Image source={{ uri: checkOutPhoto }} style={styles.logPhoto} />
                <Text style={styles.logPhotoLabel}>Check out</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function MarkTile({ title, time }: { title: string; time?: string | null }) {
  const marked = Boolean(time);
  return (
    <View
      style={[
        styles.markTile,
        { backgroundColor: marked ? faceHr.successSoft : faceHr.panel },
      ]}
    >
      <Ionicons
        name={marked ? 'checkmark-circle' : 'ellipse-outline'}
        size={22}
        color={marked ? '#15803D' : faceHr.muted}
      />
      <Text style={styles.markTitle}>{title}</Text>
      <Text style={styles.markHint}>Time</Text>
      <Text style={styles.markTime}>{time || '—'}</Text>
    </View>
  );
}

export function FaceHrPrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: IonName;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryBtn,
        (disabled || loading) && styles.primaryBtnDisabled,
        pressed && !disabled && !loading && { opacity: 0.92 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color="#FFFFFF" /> : null}
      <Text style={styles.primaryBtnText}>{loading ? 'Please wait…' : title}</Text>
    </Pressable>
  );
}

export function FaceHrPage({
  title,
  onBack,
  children,
  bottom,
  refreshing,
  onRefresh,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
  bottom?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <View style={[styles.pageHeader, { paddingTop: (insets.top || 36) + 14 }]}>
        <Pressable onPress={onBack} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={20} color={colors.textInverse} />
        </Pressable>
        <Text style={styles.pageTitle}>{title}</Text>
        {onRefresh ? (
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            style={styles.refreshBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Refresh"
          >
            <RefreshGlyph spinning={refreshing} color={colors.textInverse} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>
      <View style={styles.pageBody}>{children}</View>
      {bottom ? <View style={styles.pageBottom}>{bottom}</View> : null}
    </View>
  );
}

export function FaceHrInlineMessage({
  message,
  tone = 'warning',
}: {
  message: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
}) {
  const toneStyle = {
    info: { bg: '#EFF6FF', border: '#BFDBFE', color: '#1D4ED8', icon: 'information-circle-outline' as IonName },
    success: { bg: '#ECFDF5', border: '#A7F3D0', color: '#047857', icon: 'checkmark-circle-outline' as IonName },
    warning: { bg: '#FFFBEB', border: '#FDE68A', color: '#B45309', icon: 'warning-outline' as IonName },
    error: { bg: '#FEF2F2', border: '#FECACA', color: '#B91C1C', icon: 'alert-circle-outline' as IonName },
  }[tone];

  return (
    <View style={[styles.inline, { backgroundColor: toneStyle.bg, borderColor: toneStyle.border }]}>
      <Ionicons name={toneStyle.icon} size={18} color={toneStyle.color} />
      <Text style={[styles.inlineText, { color: '#0F172A' }]}>{message}</Text>
    </View>
  );
}

export function FaceHrNotice({
  visible,
  title,
  message,
  tone = 'error',
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  tone?: 'success' | 'warning' | 'error';
  onClose: () => void;
}) {
  const ok = tone === 'success';
  const header = ok ? (['#0F766E', '#134E4A'] as const) : tone === 'warning'
    ? (['#B45309', '#92400E'] as const)
    : (['#B91C1C', '#7F1D1D'] as const);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.noticeCard}>
          <LinearGradient colors={header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.sheetHeader}>
            <View style={styles.sheetCheck}>
              <Ionicons
                name={ok ? 'checkmark' : tone === 'warning' ? 'warning-outline' : 'alert-circle-outline'}
                size={22}
                color="#FFFFFF"
              />
            </View>
            <Text style={styles.sheetHeaderText}>{title}</Text>
          </LinearGradient>
          <View style={styles.noticeBody}>
            <Text style={styles.sheetMessage}>{message}</Text>
          </View>
          <View style={styles.sheetFooter}>
            <FaceHrPrimaryButton title="OK" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function FaceHrSavedSheet({
  visible,
  message,
  photoUri,
  matchPercent,
  latitude,
  longitude,
  time,
  onClose,
}: {
  visible: boolean;
  message: string;
  photoUri?: string | null;
  matchPercent?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  time?: string | null;
  onClose: () => void;
}) {
  const gps =
    latitude != null && longitude != null
      ? `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`
      : null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetBackdrop}>
        <View style={styles.sheetCard}>
          <LinearGradient
            colors={['#0F766E', '#134E4A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sheetHeader}
          >
            <View style={styles.sheetCheck}>
              <Ionicons name="checkmark" size={22} color="#FFFFFF" />
            </View>
            <Text style={styles.sheetHeaderText}>Attendance saved</Text>
          </LinearGradient>
          <ScrollView
            style={styles.sheetScroll}
            contentContainerStyle={styles.sheetBody}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.sheetMessage}>{message}</Text>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.sheetPhoto} />
            ) : null}
            {matchPercent != null ? (
              <View style={styles.sheetMatch}>
                <MaterialCommunityIcons name="face-recognition" size={20} color={faceHr.accentDeep} />
                <Text style={styles.sheetMatchText}>Face match {matchPercent}%</Text>
              </View>
            ) : null}
            {gps ? <FaceHrMetaRow icon="navigate-outline" label="GPS" value={gps} /> : null}
            {time ? <FaceHrMetaRow icon="time-outline" label="Time" value={time} /> : null}
          </ScrollView>
          <View style={styles.sheetFooter}>
            <FaceHrPrimaryButton title="Done" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F5F8FA',
  },
  pageHeader: {
    backgroundColor: colors.primaryDark,
    paddingBottom: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    flex: 1,
    color: colors.textInverse,
    fontSize: 18,
    fontWeight: '800',
  },
  pageBody: {
    flex: 1,
  },
  pageBottom: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: faceHr.border,
  },
  hero: {
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    gap: 14,
    ...softShadow,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: { flex: 1 },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  heroSubtitle: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12.5,
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: faceHr.ink,
  },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  metaLabel: {
    width: 64,
    fontSize: 12,
    color: '#94A3B8',
  },
  metaValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: faceHr.ink,
  },
  workerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: faceHr.border,
    overflow: 'hidden',
    ...softShadow,
  },
  workerStripe: { height: 5 },
  workerPad: { padding: 16 },
  workerTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  workerPhoto: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2.5,
    borderColor: faceHr.accentLine,
  },
  workerPhotoFallback: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: faceHr.accentSoft,
    borderWidth: 2.5,
    borderColor: faceHr.accentLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workerInfo: { flex: 1 },
  workerName: {
    fontSize: 18,
    fontWeight: '800',
    color: faceHr.ink,
  },
  workerRole: {
    marginTop: 3,
    fontSize: 13,
    color: faceHr.muted,
  },
  metaPanel: {
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: faceHr.panel,
    borderWidth: 1,
    borderColor: faceHr.border,
  },
  guide: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: faceHr.border,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    ...softShadow,
  },
  guideRow: { flexDirection: 'row', gap: 12 },
  guideRail: { alignItems: 'center', width: 36 },
  guideIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: faceHr.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideLine: {
    width: 2,
    flex: 1,
    minHeight: 22,
    marginVertical: 4,
    backgroundColor: '#CCFBF1',
  },
  guideCopy: { flex: 1, paddingTop: 2 },
  guideTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: faceHr.ink,
  },
  guideBody: {
    marginTop: 2,
    fontSize: 12.5,
    lineHeight: 18,
    color: faceHr.muted,
  },
  actionBanner: {
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...softShadow,
  },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  actionSubtitle: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12.5,
    lineHeight: 17,
  },
  emptyTimeline: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: faceHr.border,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: faceHr.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: faceHr.muted,
  },
  timeline: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: faceHr.border,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    ...softShadow,
  },
  timelineRow: { flexDirection: 'row', gap: 12 },
  timelineRail: { alignItems: 'center', width: 34 },
  timelineIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 18,
    marginTop: 4,
    backgroundColor: faceHr.border,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: faceHr.ink,
  },
  timelineWhen: {
    marginTop: 2,
    fontSize: 12.5,
    color: faceHr.muted,
  },
  summary: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: faceHr.border,
    flexDirection: 'row',
    ...softShadow,
  },
  summaryDivider: {
    width: 1,
    marginVertical: 14,
    backgroundColor: faceHr.border,
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  summaryIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryValue: {
    marginTop: 8,
    fontSize: 22,
    fontWeight: '800',
    color: faceHr.ink,
  },
  summaryLabel: {
    marginTop: 2,
    fontSize: 12,
    color: faceHr.muted,
  },
  logCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: faceHr.border,
    overflow: 'hidden',
    marginBottom: 12,
    ...softShadow,
  },
  logStripe: { height: 4 },
  logPad: { padding: 14 },
  logHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  logAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: faceHr.accentSoft,
    borderWidth: 2,
    borderColor: faceHr.accentLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logDate: {
    fontSize: 16,
    fontWeight: '800',
    color: faceHr.ink,
  },
  logStatus: {
    marginTop: 3,
    fontSize: 12.5,
    color: faceHr.muted,
  },
  markRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 8,
  },
  markTile: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  markTitle: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: '700',
    color: faceHr.ink,
  },
  markHint: {
    marginTop: 8,
    fontSize: 11,
    color: faceHr.muted,
  },
  markTime: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '700',
    color: faceHr.ink,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primaryDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  logPhotos: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  logPhotoBtn: {
    width: 96,
  },
  logPhoto: {
    width: 96,
    height: 72,
    borderRadius: 12,
    backgroundColor: faceHr.panel,
  },
  logPhotoLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '700',
    color: faceHr.muted,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 24, 18, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  sheetCard: {
    width: '100%',
    maxHeight: '86%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
  },
  noticeCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
  },
  noticeBody: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
  },
  inline: {
    marginTop: 16,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  inlineText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '600',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  sheetCheck: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeaderText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  sheetScroll: {
    flexGrow: 0,
  },
  sheetBody: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 12,
  },
  sheetMessage: {
    color: faceHr.ink,
    fontSize: 15,
    lineHeight: 22,
  },
  sheetPhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    backgroundColor: faceHr.panel,
  },
  sheetMatch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: faceHr.accentSoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: faceHr.accentLine,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  sheetMatchText: {
    color: faceHr.accentDeep,
    fontSize: 14.5,
    fontWeight: '700',
  },
  sheetFooter: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 16,
  },
});
