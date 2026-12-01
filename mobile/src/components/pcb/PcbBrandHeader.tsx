import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';
import { RefreshGlyph } from '../RefreshGlyph';

const headerBg = require('../../../assets/images/pcb/header-bg.jpg');
const pcbLogo = require('../../../assets/images/pcb-logo-header.png');

const ROW_HEIGHT = 74;

/** Header block sizing; `overlap` is how far the first card should be pulled up into the artwork. */
export function usePcbHeaderMetrics() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const height = Math.round(Math.min(Math.max(width * 0.5625 + insets.top * 0.5, 236), 300));
  const rowTop = insets.top + 8;
  return { height, rowTop, overlap: height - (rowTop + ROW_HEIGHT + 14) };
}

type RefreshProps = {
  onRefresh?: () => void;
  refreshing?: boolean;
};

type HomeHeaderProps = RefreshProps & {
  variant: 'home';
  onNotificationPress?: () => void;
  showNotificationDot?: boolean;
};

type HrHeaderProps = RefreshProps & {
  variant: 'hr';
  title: string;
  subtitle: string;
  onBack: () => void;
};

type Props = HomeHeaderProps | HrHeaderProps;

function GoldSwoosh() {
  return (
    <Svg width={104} height={10} viewBox="0 0 104 10">
      <Path
        d="M2 8 C30 1 70 0 102 4"
        stroke={colors.secondary}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

function RefreshButton({ onPress, spinning }: { onPress: () => void; spinning?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Refresh"
      onPress={onPress}
      disabled={spinning}
      style={styles.roundBtn}
      hitSlop={8}
    >
      <RefreshGlyph spinning={spinning} color={colors.textInverse} size={20} />
    </Pressable>
  );
}

export function PcbBrandHeader(props: Props) {
  const { height, rowTop } = usePcbHeaderMetrics();

  return (
    <View style={{ height }}>
      <Image source={headerBg} style={[styles.bg, { height }]} resizeMode="stretch" />

      <View style={[styles.row, { marginTop: rowTop }]}>
        <View style={styles.logoBlock}>
          <Image source={pcbLogo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.logoCaption} numberOfLines={1}>
            Pakistan Cricket Board
          </Text>
        </View>

        <View style={styles.divider} />

        {props.variant === 'home' ? (
          <>
            <View style={styles.titleBlock}>
              <Text style={styles.homeTitle} numberOfLines={2}>
                Pakistan Cricket Board
              </Text>
              <GoldSwoosh />
            </View>
            {props.onRefresh ? (
              <RefreshButton onPress={props.onRefresh} spinning={props.refreshing} />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                onPress={props.onNotificationPress}
                style={styles.roundBtn}
                hitSlop={8}
              >
                <Ionicons name="notifications-outline" size={21} color={colors.textInverse} />
                {props.showNotificationDot ? <View style={styles.dot} /> : null}
              </Pressable>
            )}
          </>
        ) : (
          <>
            <View style={styles.titleBlock}>
              <Text style={styles.hrTitle} numberOfLines={1}>
                {props.title}
              </Text>
              <Text style={styles.hrSubtitle} numberOfLines={1}>
                {props.subtitle}
              </Text>
            </View>
            {props.onRefresh ? (
              <RefreshButton onPress={props.onRefresh} spinning={props.refreshing} />
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={props.onBack}
              style={styles.roundBtn}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={21} color={colors.textInverse} />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    width: '100%',
  },
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  logoBlock: {
    alignItems: 'center',
    width: 80,
  },
  logo: {
    width: 46,
    height: 58,
  },
  logoCaption: {
    marginTop: 1,
    color: colors.textInverse,
    fontSize: 7,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  divider: {
    width: 1,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  titleBlock: {
    flex: 1,
  },
  homeTitle: {
    color: colors.textInverse,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
    marginBottom: 2,
  },
  hrTitle: {
    color: colors.textInverse,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  hrSubtitle: {
    marginTop: 3,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12.5,
  },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.notification,
    borderWidth: 1.5,
    borderColor: colors.primaryDark,
  },
});
