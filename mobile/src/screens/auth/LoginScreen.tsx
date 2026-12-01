import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getErrorMessage } from '../../api/client';
import { config } from '../../config';
import { useAuthStore } from '../../store/authStore';
import { getRememberMe, setRememberMe } from '../../utils/storage';
import {
  BackgroundStar,
  BatsmanSilhouette,
  BottomRightWaves,
  GoldStar,
  TopLeftWaves,
} from './LoginDecorations';

const GOLD = '#D4AF37';
const GREEN_DEEP = '#0B5C35';
const GREEN_BTN_TOP = '#05532B';
const GREEN_BTN_BOT = '#0A4324';
const FIELD_FILL = '#F4F8F5';
const ICON_BADGE = '#D1E7DD';
const HINT = '#8A9A90';
const LABEL = '#2C2C2E';

const pcbLogo = require('../../../assets/images/logo.png');
const stadiumBg = require('../../../assets/images/splash-bg.png');

function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const bypassLogin = useAuthStore((s) => s.bypassLogin);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [cnic, setCnic] = useState('');
  const [password, setPassword] = useState('');
  const [obscurePassword, setObscurePassword] = useState(true);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cnicFocused, setCnicFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [busy, setBusy] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(28)).current;
  const glowAnim = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.75,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.4,
          duration: 2200,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [fadeAnim, slideAnim, glowAnim]);

  useEffect(() => {
    void (async () => {
      const saved = await getRememberMe();
      if (saved.remember && saved.cnic) {
        setCnic(saved.cnic);
        setRemember(true);
      }
    })();
  }, []);

  const onSubmit = async () => {
    setError(null);
    const trimmedCnic = cnic.trim();
    setBusy(true);
    try {
      if (config.BYPASS_LOGIN) {
        if (remember && trimmedCnic) {
          await setRememberMe(true, trimmedCnic);
        }
        bypassLogin();
        return;
      }
      if (!trimmedCnic || password.length < 6) {
        setError('Enter your CNIC and password.');
        return;
      }
      await login(trimmedCnic, password);
      await setRememberMe(remember, trimmedCnic);
    } catch (e: unknown) {
      setError(getErrorMessage(e, 'Login failed. Check CNIC and password.'));
    } finally {
      setBusy(false);
    }
  };

  const cardWidth = Math.min(width - 40, 360);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Decorative layer — never steal taps from the form */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LinearGradient
          colors={['#05381E', '#0A4A28', '#062818', '#001A0D']}
          locations={[0, 0.28, 0.62, 1]}
          style={StyleSheet.absoluteFill}
        />

        <Image
          source={stadiumBg}
          style={[styles.stadium, { width, height: height * 0.55, top: height * 0.12 }]}
          resizeMode="cover"
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <LinearGradient
          colors={[
            'rgba(5,56,30,0.55)',
            'rgba(5,56,30,0.25)',
            'rgba(0,26,13,0.45)',
            'rgba(0,26,13,0.92)',
          ]}
          locations={[0, 0.35, 0.7, 1]}
          style={[styles.stadiumScrim, { height: height * 0.55, top: height * 0.12 }]}
        />

        <Animated.View
          style={[
            styles.lightBloom,
            {
              top: height * 0.22,
              opacity: glowAnim,
            },
          ]}
        />

        <TopLeftWaves width={Math.min(240, width * 0.58)} height={170} />
        <BackgroundStar size={Math.min(210, width * 0.52)} />
        <BottomRightWaves width={Math.min(280, width * 0.7)} height={210} />
        <BatsmanSilhouette width={Math.min(150, width * 0.36)} height={170} />
      </View>

      <KeyboardAvoidingView
        style={styles.formLayer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              minHeight: height,
              paddingTop: Math.max(insets.top + 12, 28),
              paddingBottom: Math.max(insets.bottom + 16, 24),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            {/* Branding */}
            <View style={styles.brandBlock}>
              <View style={styles.logoBadge}>
                <Image source={pcbLogo} style={styles.logoImage} resizeMode="contain" />
              </View>
              <Text style={styles.orgTitle}>Pakistan Cricket Board</Text>
              <Text style={styles.orgSubtitle}>Staff Management System</Text>
              <View style={styles.starDivider}>
                <View style={styles.goldRule} />
                <GoldStar size={11} />
                <View style={styles.goldRule} />
              </View>
            </View>

            {/* Login card */}
            <View style={[styles.cardOuter, { width: cardWidth }]} collapsable={false}>
              <View style={styles.cardGlow} pointerEvents="none" />
              <View style={styles.card} collapsable={false}>
                {/* CNIC */}
                <View
                  style={[
                    styles.field,
                    cnicFocused && styles.fieldFocused,
                  ]}
                  collapsable={false}
                >
                  <View style={styles.iconBadge} pointerEvents="none">
                    <Ionicons name="card-outline" size={16} color={GREEN_DEEP} />
                  </View>
                  <TextInput
                    style={styles.input}
                    value={cnic}
                    onChangeText={(t) => setCnic(formatCnicInput(t))}
                    placeholder="CNIC (17301-8912749-1)"
                    placeholderTextColor={HINT}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="number-pad"
                    textContentType="username"
                    returnKeyType="next"
                    editable={!busy}
                    onFocus={() => setCnicFocused(true)}
                    onBlur={() => setCnicFocused(false)}
                  />
                </View>

                {/* Password */}
                <View
                  style={[
                    styles.field,
                    passwordFocused && styles.fieldFocused,
                  ]}
                  collapsable={false}
                >
                  <View style={styles.iconBadge} pointerEvents="none">
                    <Ionicons name="lock-closed" size={16} color={GREEN_DEEP} />
                  </View>
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor={HINT}
                    secureTextEntry={obscurePassword}
                    textContentType="password"
                    returnKeyType="done"
                    editable={!busy}
                    onSubmitEditing={() => void onSubmit()}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                  />
                  <Pressable
                    onPress={() => setObscurePassword((v) => !v)}
                    hitSlop={10}
                    style={styles.eyeBtn}
                    accessibilityLabel={obscurePassword ? 'Show password' : 'Hide password'}
                  >
                    <Ionicons
                      name={obscurePassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color={HINT}
                    />
                  </Pressable>
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <View style={styles.rowBetween}>
                  <Pressable
                    style={styles.rememberRow}
                    onPress={() => setRemember((v) => !v)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: remember }}
                  >
                    <View style={[styles.checkbox, remember && styles.checkboxOn]}>
                      {remember ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
                    </View>
                    <Text style={styles.rememberText}>Remember Me</Text>
                  </Pressable>
                  <Pressable hitSlop={8}>
                    <Text style={styles.forgot}>Forgot Password?</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => void onSubmit()}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.loginBtnWrap,
                    pressed && !busy ? styles.pressed : null,
                    busy ? styles.busy : null,
                  ]}
                >
                  <LinearGradient
                    colors={[GREEN_BTN_TOP, '#074428', GREEN_BTN_BOT]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.loginBtn}
                  >
                    {busy ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.loginBtnText}>Login →</Text>
                    )}
                  </LinearGradient>
                </Pressable>

              </View>
            </View>

            {/* Slogan */}
            <View style={styles.sloganRow}>
              <View style={styles.sloganLine} />
              <Text style={styles.slogan}>PLAY  •  INSPIRE  •  EXCEL</Text>
              <View style={styles.sloganLine} />
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <GoldStar size={10} />
              <Text style={styles.footerText}>Pakistan Cricket Board</Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#001A0D',
    overflow: 'hidden',
  },
  formLayer: {
    flex: 1,
    zIndex: 10,
    elevation: 10,
  },
  stadium: {
    position: 'absolute',
    left: 0,
    opacity: 0.42,
  },
  stadiumScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  lightBloom: {
    position: 'absolute',
    alignSelf: 'center',
    left: '15%',
    right: '15%',
    height: 160,
    borderRadius: 100,
    backgroundColor: 'rgba(200, 230, 255, 0.18)',
  },
  scrollContent: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  content: {
    width: '100%',
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 18,
  },
  logoBadge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
    borderWidth: 2,
    borderColor: 'rgba(212,175,55,0.55)',
  },
  logoImage: {
    width: 96,
    height: 96,
  },
  orgTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  orgSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13.5,
    fontWeight: '500',
    letterSpacing: 1.6,
    textAlign: 'center',
    marginTop: 6,
  },
  starDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  goldRule: {
    width: 36,
    height: StyleSheet.hairlineWidth + 0.5,
    backgroundColor: GOLD,
    opacity: 0.85,
  },
  cardOuter: {
    marginVertical: 8,
  },
  cardGlow: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: -6,
    height: 28,
    borderRadius: 40,
    backgroundColor: 'rgba(212,175,55,0.28)',
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(212,175,55,0.45)',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  field: {
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: FIELD_FILL,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    zIndex: 2,
  },
  fieldFocused: {
    borderColor: GREEN_DEEP,
    backgroundColor: '#FFFFFF',
    shadowColor: GREEN_DEEP,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ICON_BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: '#1A1A1A',
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    paddingRight: 8,
    minHeight: 44,
  },
  eyeBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  error: {
    color: '#B42318',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
    marginTop: -4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    marginTop: 2,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#C5CDD4',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: GREEN_DEEP,
    borderColor: GREEN_DEEP,
  },
  rememberText: {
    color: LABEL,
    fontSize: 13.5,
    fontWeight: '500',
  },
  forgot: {
    color: GREEN_DEEP,
    fontSize: 13.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  loginBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: GOLD,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  loginBtn: {
    height: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 16.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
  busy: {
    opacity: 0.75,
  },
  sloganRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 28,
  },
  sloganLine: {
    width: 28,
    height: StyleSheet.hairlineWidth + 0.5,
    backgroundColor: GOLD,
    opacity: 0.85,
  },
  slogan: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3.2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 4,
  },
  footerText: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
});
