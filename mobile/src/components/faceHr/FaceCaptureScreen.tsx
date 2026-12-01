import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Ellipse, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { hideSystemNavigation } from '../../utils/systemNavigation';

type Mode = 'register' | 'attendance';

const REGISTER_STEPS = [
  'Photo 1 of 3 — Hold steady, face fills the frame',
  'Photo 2 of 3 — Brighter light, look straight at the camera',
  'Photo 3 of 3 — Keep still, face clearly visible',
];

/**
 * CDA face capture: live front camera, oval guide, sweeping scan line.
 * Registration counts down and takes 3 photos on its own.
 * Attendance takes 3 frames across one 5-second countdown.
 */
export function FaceCaptureScreen({
  title,
  mode,
  onComplete,
  onCancel,
}: {
  title: string;
  mode: Mode;
  onComplete: (photos: [string, string, string]) => void;
  onCancel: () => void;
}) {
  const cameraRef = useRef<CameraView>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [permission, requestPermission] = useCameraPermissions();
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState('Starting camera...');
  const [count, setCount] = useState(mode === 'attendance' ? 5 : 3);
  const [pause, setPause] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    hideSystemNavigation();
  }, []);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const shoot = async () => {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.75,
        shutterSound: false,
      });
      if (!photo?.uri) throw new Error('Camera did not return a photo.');
      return photo.uri;
    };

    void (async () => {
      try {
        if (mode === 'attendance') {
          setPause(false);
          setInfo('Hold still — one attendance photo');
          setCount(3);
          for (let left = 2; left >= 1; left -= 1) {
            await sleep(1000);
            if (cancelled) return;
            setCount(left);
          }
          await sleep(400);
          if (cancelled) return;
          const uri = await shoot();
          if (cancelled) return;
          setPause(true);
          setInfo('Attendance photo captured');
          await sleep(350);
          if (!cancelled) onCompleteRef.current([uri, uri, uri]);
          return;
        }

        const uris: string[] = [];
        for (let i = 0; i < 3; i += 1) {
          if (cancelled) return;
          setPause(false);
          setInfo(REGISTER_STEPS[i]);
          setCount(3);
          for (let left = 2; left >= 1; left -= 1) {
            await sleep(1000);
            if (cancelled) return;
            setCount(left);
          }
          await sleep(200);
          if (cancelled) return;
          uris.push(await shoot());
          if (uris.length >= 3) {
            if (!cancelled) onCompleteRef.current(uris as [string, string, string]);
            return;
          }
          setPause(true);
          setInfo(`Photo ${uris.length} saved.\nNext: ${REGISTER_STEPS[uris.length]}`);
          await sleep(700);
        }
      } catch (error) {
        if (!cancelled) {
          setInfo(error instanceof Error ? error.message : 'Capture error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mode, ready]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.bar, { paddingTop: (insets.top || 36) + 12 }]}>
        <Pressable onPress={onCancel} hitSlop={10} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={styles.stage}>
        {permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="front"
            mode="picture"
            onCameraReady={() => setReady(true)}
          />
        ) : (
          <View style={styles.center}>
            <Text style={styles.info}>Camera permission is required.</Text>
            <Pressable onPress={() => void requestPermission()} style={styles.permit}>
              <Text style={styles.permitText}>Allow camera</Text>
            </Pressable>
          </View>
        )}

        {permission?.granted ? <ScanOverlay flash={pause} /> : null}
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(24, insets.bottom + 12) }]}>
        <Text style={styles.info}>{info}</Text>
        {permission?.granted && ready && !pause ? <Text style={styles.count}>{count}</Text> : null}
      </View>
    </View>
  );
}

/** CDA face guide: dimmed outside an oval, lime stroke, sweeping scan line, corner ticks. */
function ScanOverlay({ flash }: { flash: boolean }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const progress = useRef(new Animated.Value(0)).current;
  const [p, setP] = useState(0);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]),
    );
    const id = progress.addListener(({ value }) => setP(value));
    loop.start();
    return () => {
      loop.stop();
      progress.removeListener(id);
    };
  }, [progress]);

  const color = flash ? '#16A34A' : '#84CC16';
  const w = size.width;
  const h = size.height;
  const ovalW = w * 0.58;
  const ovalH = h * 0.68;
  const cx = w / 2;
  const cy = h * 0.48;
  const y = cy - ovalH / 2 + ovalH * p;
  const dy = ovalH === 0 ? 0 : (y - cy) / (ovalH / 2);
  const half = (ovalW / 2) * Math.sqrt(Math.max(0, 1 - dy * dy));
  const shade =
    w > 0
      ? `M0 0 H${w} V${h} H0 Z M${cx} ${cy} m${-ovalW / 2},0 a${ovalW / 2},${ovalH / 2} 0 1,0 ${ovalW},0 a${ovalW / 2},${ovalH / 2} 0 1,0 ${-ovalW},0`
      : '';
  const box = {
    left: cx - ovalW / 2 - 14,
    right: cx + ovalW / 2 + 14,
    top: cy - ovalH / 2 - 14,
    bottom: cy + ovalH / 2 + 14,
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      }}
    >
      {w > 0 ? (
        <Svg width={w} height={h}>
          <Path d={shade} fill="rgba(0,0,0,0.35)" fillRule="evenodd" />
          <Ellipse cx={cx} cy={cy} rx={ovalW / 2} ry={ovalH / 2} stroke={color} strokeWidth={3} fill="none" />
          {half > 1 ? (
            <>
              <Defs>
                <LinearGradient id="scanTrail" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={color} stopOpacity="0" />
                  <Stop offset="1" stopColor={color} stopOpacity="0.35" />
                </LinearGradient>
              </Defs>
              <Rect x={cx - half} y={y - 28} width={half * 2} height={30} fill="url(#scanTrail)" />
              <Rect x={cx - half} y={y - 2} width={half * 2} height={4} fill={color} />
            </>
          ) : null}
          <Line x1={box.left} y1={box.top} x2={box.left + 22} y2={box.top} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.left} y1={box.top} x2={box.left} y2={box.top + 22} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.right} y1={box.top} x2={box.right - 22} y2={box.top} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.right} y1={box.top} x2={box.right} y2={box.top + 22} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.left} y1={box.bottom} x2={box.left + 22} y2={box.bottom} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.left} y1={box.bottom} x2={box.left} y2={box.bottom - 22} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.right} y1={box.bottom} x2={box.right - 22} y2={box.bottom} stroke={color} strokeWidth={4} strokeLinecap="round" />
          <Line x1={box.right} y1={box.bottom} x2={box.right} y2={box.bottom - 22} stroke={color} strokeWidth={4} strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#123B5D' },
  bar: {
    paddingHorizontal: 8,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  stage: { flex: 1, backgroundColor: '#000000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  footer: { minHeight: 120, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, alignItems: 'center' },
  info: { color: '#FFFFFF', fontSize: 18, textAlign: 'center', lineHeight: 24 },
  count: { color: '#FFFFFF', fontSize: 56, fontWeight: '700', marginTop: 4 },
  permit: {
    marginTop: 16,
    backgroundColor: '#0B5C35',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  permitText: { color: '#FFFFFF', fontWeight: '700' },
});
