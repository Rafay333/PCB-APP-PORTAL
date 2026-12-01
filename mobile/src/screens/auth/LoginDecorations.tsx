import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';

const GOLD = '#D4AF37';
const GOLD_BRIGHT = '#F1C40F';
const GREEN_DEEP = '#05381E';
const GREEN_MID = '#0C5028';

/** Top-left sweeping gold/emerald wave ribbons */
export function TopLeftWaves({ width = 220, height = 160 }: { width?: number; height?: number }) {
  return (
    <View style={[styles.topLeft, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 220 160">
        <Defs>
          <SvgGradient id="waveFill1" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={GREEN_MID} stopOpacity="0.95" />
            <Stop offset="100%" stopColor={GREEN_DEEP} stopOpacity="0.85" />
          </SvgGradient>
          <SvgGradient id="goldStroke" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={GOLD_BRIGHT} />
            <Stop offset="100%" stopColor={GOLD} />
          </SvgGradient>
        </Defs>
        <Path
          d="M-10,-10 C40,20 70,55 55,95 C40,135 10,150 -10,155 Z"
          fill="url(#waveFill1)"
        />
        <Path
          d="M-10,-10 C55,10 100,40 95,85 C90,125 45,148 -10,152"
          fill="none"
          stroke="url(#goldStroke)"
          strokeWidth="2.5"
        />
        <Path
          d="M-10,20 C50,35 85,60 78,100 C72,130 30,145 -10,148"
          fill="none"
          stroke={GOLD}
          strokeWidth="1.5"
          opacity="0.7"
        />
        <Path
          d="M0,-10 C80,5 130,35 125,80 C120,120 70,145 20,155"
          fill={GREEN_DEEP}
          opacity="0.55"
        />
        <Path
          d="M0,-10 C80,5 130,35 125,80 C120,120 70,145 20,155"
          fill="none"
          stroke={GOLD}
          strokeWidth="2"
        />
      </Svg>
    </View>
  );
}

/** Large translucent PCB-style 5-point star (upper right watermark) */
export function BackgroundStar({ size = 200 }: { size?: number }) {
  return (
    <View style={[styles.starWrap, { width: size, height: size }]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <SvgGradient id="starFill" x1="0.5" y1="0" x2="0.5" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#D4AF37" stopOpacity="0.08" />
          </SvgGradient>
        </Defs>
        <Path
          d="M50 4 L61.8 36.2 L96 38 L69 60 L78.5 93 L50 76 L21.5 93 L31 60 L4 38 L38.2 36.2 Z"
          fill="url(#starFill)"
          stroke={GOLD}
          strokeWidth="0.6"
          strokeOpacity="0.35"
        />
        {/* Inner calligraphy-inspired arcs */}
        <Path
          d="M42 42 Q50 28 58 42 Q62 50 50 55 Q38 50 42 42"
          fill="none"
          stroke={GREEN_DEEP}
          strokeWidth="1.2"
          opacity="0.35"
        />
        <Path
          d="M45 48 Q50 40 55 48"
          fill="none"
          stroke={GREEN_DEEP}
          strokeWidth="1"
          opacity="0.3"
        />
      </Svg>
    </View>
  );
}

/** Bottom-right wave ribbons */
export function BottomRightWaves({ width = 260, height = 200 }: { width?: number; height?: number }) {
  return (
    <View style={[styles.bottomRight, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 260 200">
        <Defs>
          <SvgGradient id="botWave" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={GREEN_MID} stopOpacity="0.9" />
            <Stop offset="100%" stopColor={GREEN_DEEP} stopOpacity="0.95" />
          </SvgGradient>
        </Defs>
        <Path
          d="M260,200 C200,180 160,140 175,95 C190,50 230,30 270,20 L270,210 Z"
          fill="url(#botWave)"
        />
        <Path
          d="M260,200 C190,175 140,130 155,85 C170,40 220,20 270,10"
          fill="none"
          stroke={GOLD}
          strokeWidth="2.5"
        />
        <Path
          d="M260,200 C210,185 170,155 180,110 C190,70 230,50 270,45"
          fill="none"
          stroke={GOLD_BRIGHT}
          strokeWidth="1.5"
          opacity="0.75"
        />
        <Path
          d="M260,200 C220,190 185,170 195,130 C205,95 235,80 270,75"
          fill={GREEN_DEEP}
          opacity="0.5"
        />
      </Svg>
    </View>
  );
}

/** Cricket batsman silhouette (bottom-right, mid-swing) */
export function BatsmanSilhouette({ width = 140, height = 160 }: { width?: number; height?: number }) {
  return (
    <View style={[styles.batsman, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 140 160">
        <G fill={GREEN_DEEP} opacity="0.55">
          {/* Helmet */}
          <Path d="M72 28 C82 22 94 28 96 40 C98 50 90 56 80 54 C70 52 64 42 68 32 C69 30 70 29 72 28 Z" />
          {/* Face grill hint */}
          <Path d="M78 36 L88 42" stroke={GREEN_MID} strokeWidth="1.5" fill="none" opacity="0.4" />
          {/* Torso */}
          <Path d="M70 54 C58 58 50 72 52 90 L58 118 C62 128 78 130 86 120 L92 95 C96 75 88 58 78 54 Z" />
          {/* Front arm + bat */}
          <Path d="M86 70 C100 62 118 55 128 48 C132 46 136 50 132 54 C118 68 102 82 90 92 Z" />
          <Path d="M124 46 C130 40 138 52 134 70 C130 88 122 100 118 98 C114 96 116 80 120 64 C122 54 122 48 124 46 Z" />
          {/* Back arm */}
          <Path d="M58 72 C42 78 30 90 28 102 C26 110 34 112 40 106 C48 96 56 88 64 82 Z" />
          {/* Pads / legs */}
          <Path d="M58 118 C54 130 50 145 52 155 L68 155 C70 140 72 128 74 120 Z" />
          <Path d="M78 120 C80 135 82 148 86 155 L100 155 C98 140 94 128 90 120 Z" />
          {/* Gloves hint */}
          <Circle cx="40" cy="104" r="7" />
          <Circle cx="90" cy="90" r="6" />
        </G>
      </Svg>
    </View>
  );
}

/** Small gold 5-point star ornament */
export function GoldStar({ size = 12, color = GOLD }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2 L14.9 9.1 L22.5 9.5 L16.4 14.2 L18.5 21.5 L12 17.4 L5.5 21.5 L7.6 14.2 L1.5 9.5 L9.1 9.1 Z"
        fill={color}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  topLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1,
  },
  starWrap: {
    position: 'absolute',
    top: '8%',
    right: -20,
    zIndex: 1,
  },
  bottomRight: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    zIndex: 1,
  },
  batsman: {
    position: 'absolute',
    bottom: 48,
    right: 8,
    zIndex: 2,
  },
});
