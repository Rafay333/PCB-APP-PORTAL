import { StyleSheet, View, ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { colors } from '../../theme';

/** Curved green/gold ribbon transition under PCB headers */
export function HeaderWaveTransition({
  width,
  height = 36,
  style,
}: {
  width: number;
  height?: number;
  style?: ViewStyle;
}) {
  return (
    <View style={[{ width, height }, style]} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <SvgGradient id="waveGreen" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={colors.primaryDark} />
            <Stop offset="55%" stopColor={colors.primary} />
            <Stop offset="100%" stopColor={colors.deepGreen} />
          </SvgGradient>
        </Defs>
        <Path
          d={`M0,0 L${width},0 L${width},${height * 0.35} C${width * 0.72},${height * 1.05} ${width * 0.28},${height * 0.15} 0,${height * 0.85} Z`}
          fill="url(#waveGreen)"
        />
        <Path
          d={`M0,${height * 0.2} C${width * 0.25},${height * 0.95} ${width * 0.55},${height * 0.05} ${width},${height * 0.55} L${width},${height} L0,${height} Z`}
          fill={colors.background}
        />
        <Path
          d={`M0,${height * 0.55} C${width * 0.3},${height * 1.1} ${width * 0.65},${height * 0.2} ${width},${height * 0.7}`}
          fill="none"
          stroke={colors.secondary}
          strokeWidth={1.6}
          opacity={0.85}
        />
        <Path
          d={`M0,${height * 0.7} C${width * 0.35},${height * 1.05} ${width * 0.7},${height * 0.35} ${width},${height * 0.82}`}
          fill="none"
          stroke={colors.secondary}
          strokeWidth={1}
          opacity={0.45}
        />
      </Svg>
    </View>
  );
}

/** Soft PCB star watermark */
export function PcbStarWatermark({
  size = 120,
  opacity = 0.12,
  style,
}: {
  size?: number;
  opacity?: number;
  style?: ViewStyle;
}) {
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d="M50 4 L61.8 36.2 L96 38 L69 60 L78.5 93 L50 76 L21.5 93 L31 60 L4 38 L38.2 36.2 Z"
          fill={colors.secondary}
          opacity={opacity}
        />
      </Svg>
    </View>
  );
}

/** Face scan illustration used on Home HR card and HR banner */
export function FaceScanIllustration({
  size = 88,
  light = false,
  badge = 'fingerprint',
}: {
  size?: number;
  light?: boolean;
  badge?: 'fingerprint' | 'check';
}) {
  const frame = light ? '#A8F0D0' : colors.primary;
  const skin = light ? '#F3D7C2' : '#E8C4A8';
  const hair = light ? '#2C2C2E' : '#1C1C1E';
  const shirt = light ? '#0E6B4A' : colors.primaryDark;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <SvgGradient id="faceBg" x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0%" stopColor={light ? '#0A7A52' : colors.primaryLight} />
            <Stop offset="100%" stopColor={light ? '#055C3C' : '#FFFFFF'} />
          </SvgGradient>
        </Defs>
        {!light ? <Circle cx="50" cy="50" r="46" fill="url(#faceBg)" /> : null}

        {/* Scan brackets */}
        <Path d="M18 30 L18 18 L30 18" stroke={frame} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <Path d="M70 18 L82 18 L82 30" stroke={frame} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <Path d="M18 70 L18 82 L30 82" stroke={frame} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <Path d="M70 82 L82 82 L82 70" stroke={frame} strokeWidth="3.2" fill="none" strokeLinecap="round" />

        {/* Head */}
        <Circle cx="50" cy="42" r="16" fill={skin} />
        <Path d="M34 38 C36 24 64 24 66 38 C64 30 36 30 34 38 Z" fill={hair} />
        {/* Shoulders */}
        <Path d="M28 78 C32 62 68 62 72 78 L72 88 L28 88 Z" fill={shirt} />

        {/* Badge */}
        <Circle cx="72" cy="72" r="13" fill={colors.surface} />
        <Circle cx="72" cy="72" r="11" fill={badge === 'check' ? '#12B76A' : colors.primaryLight} />
        {badge === 'check' ? (
          <Path
            d="M66.5 72 L70 75.5 L78 67.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <Path
            d="M68 72 C68 68 76 68 76 72 C76 76 68 76 68 72 M72 66 L72 78"
            stroke={colors.primary}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />
        )}
      </Svg>
    </View>
  );
}

/** Compact face icon for service cards */
export function FaceRegisterIcon({ size = 52 }: { size?: number }) {
  return (
    <View style={[styles.iconWrap, { width: size, height: size, borderRadius: 14 }]}>
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24">
        <Path
          d="M4 8 V4 H8 M16 4 H20 V8 M20 16 V20 H16 M8 20 H4 V16"
          stroke={colors.primaryDark}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx="12" cy="10" r="3" stroke={colors.primaryDark} strokeWidth="1.6" fill="none" />
        <Path
          d="M7.5 18 C8.5 15 15.5 15 16.5 18"
          stroke={colors.primaryDark}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx="18" cy="18" r="3.2" fill={colors.primary} />
        <Path d="M18 16.6 V18 L19 18.7" stroke="#FFF" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export function AttendanceIcon({ size = 52 }: { size?: number }) {
  return (
    <View style={[styles.iconWrap, { width: size, height: size, borderRadius: 14 }]}>
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24">
        <Path
          d="M7 3 V6 M17 3 V6 M4 9 H20 M6 5 H18 C19.1 5 20 5.9 20 7 V19 C20 20.1 19.1 21 18 21 H6 C4.9 21 4 20.1 4 19 V7 C4 5.9 4.9 5 6 5 Z"
          stroke={colors.primaryDark}
          strokeWidth="1.7"
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx="16.5" cy="16.5" r="4" fill={colors.primary} />
        <Path d="M16.5 14.6 V16.5 L17.8 17.4" stroke="#FFF" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export function AttendanceLogIcon({ size = 52 }: { size?: number }) {
  return (
    <View style={[styles.iconWrap, { width: size, height: size, borderRadius: 14 }]}>
      <Svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24">
        <Path
          d="M8 3.5 H16 C17.1 3.5 18 4.4 18 5.5 V20.5 L12 17.5 L6 20.5 V5.5 C6 4.4 6.9 3.5 8 3.5 Z"
          stroke={colors.primaryDark}
          strokeWidth="1.7"
          fill="none"
          strokeLinejoin="round"
        />
        <Circle cx="12" cy="10" r="2.3" stroke={colors.primaryDark} strokeWidth="1.4" fill="none" />
        <Path
          d="M9.4 14.6 C10.2 13.2 13.8 13.2 14.6 14.6"
          stroke={colors.primaryDark}
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/** Soft bottom wave accents for HR screen */
export function BottomWaveAccent({ width, height = 90 }: { width: number; height?: number }) {
  return (
    <View style={[styles.bottomWave, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path
          d={`M0,${height} C${width * 0.2},${height * 0.3} ${width * 0.45},${height * 0.85} ${width * 0.7},${height * 0.4} C${width * 0.88},${height * 0.1} ${width * 0.95},${height * 0.55} ${width},${height * 0.35} L${width},${height} Z`}
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d={`M0,${height * 0.85} C${width * 0.22},${height * 0.45} ${width * 0.48},${height} ${width * 0.75},${height * 0.55} C${width * 0.9},${height * 0.28} ${width},${height * 0.55} ${width},${height * 0.48}`}
          fill="none"
          stroke={colors.secondary}
          strokeWidth={1.6}
          opacity={0.45}
        />
        <Path
          d={`M0,${height} C${width * 0.3},${height * 0.6} ${width * 0.55},${height} ${width * 0.82},${height * 0.62} C${width * 0.94},${height * 0.4} ${width},${height * 0.7} ${width},${height * 0.62} L${width},${height} Z`}
          fill={colors.primary}
          opacity={0.07}
        />
      </Svg>
    </View>
  );
}

/** Faint batsman watermark for HR footer */
export function HrBatsmanWatermark({ width = 150, height = 170 }: { width?: number; height?: number }) {
  return (
    <View style={[styles.batsman, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 140 160">
        <Path
          d="M72 28 C82 22 94 28 96 40 C98 50 90 56 80 54 C70 52 64 42 68 32 C69 30 70 29 72 28 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M70 54 C58 58 50 72 52 90 L58 118 C62 128 78 130 86 120 L92 95 C96 75 88 58 78 54 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M86 70 C100 62 118 55 128 48 C132 46 136 50 132 54 C118 68 102 82 90 92 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M124 46 C130 40 138 52 134 70 C130 88 122 100 118 98 C114 96 116 80 120 64 C122 54 122 48 124 46 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M58 72 C42 78 30 90 28 102 C26 110 34 112 40 106 C48 96 56 88 64 82 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M58 118 C54 130 50 145 52 155 L68 155 C70 140 72 128 74 120 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
        <Path
          d="M78 120 C80 135 82 148 86 155 L100 155 C98 140 94 128 90 120 Z"
          fill={colors.primaryDark}
          opacity={0.1}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomWave: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  batsman: {
    position: 'absolute',
    right: 8,
    bottom: 8,
  },
});
