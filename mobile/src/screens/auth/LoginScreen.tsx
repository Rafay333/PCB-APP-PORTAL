import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { z } from 'zod';
import { getErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { getRememberMe, setRememberMe } from '../../utils/storage';

const TITLE_GREEN = '#137A47';
const FIELD_FILL = '#F5F5F5';
const HINT = '#8E939A';
const ICON = '#C4C8CE';
const LABEL = '#2C2C2E';
const LOGIN_GREEN = '#004D2C';

const splashBg = require('../../../assets/images/splash-bg.png');

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export function LoginScreen() {
  const login = useAuthStore((s) => s.login);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [obscurePassword, setObscurePassword] = useState(true);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const saved = await getRememberMe();
      if (saved.remember && saved.email) {
        setRemember(true);
        setEmail(saved.email);
      }
    })();
  }, []);

  const onSubmit = async () => {
    setError(null);
    const parsed = loginSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setError(fieldErrors.email?.[0] || fieldErrors.password?.[0] || 'Check your details');
      return;
    }

    setBusy(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      await setRememberMe(remember, parsed.data.email);
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed'));
    } finally {
      setBusy(false);
    }
  };

  // More hero = more of the full stadium art; sheet sits lower
  const sheetMinHeight = Math.min(Math.max(height * 0.46, 360), 480);
  const heroHeight = Math.max(height - sheetMinHeight, height * 0.48);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Full-bleed background — art already includes PCB logo + name */}
      <Image
        source={splashBg}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width,
          height,
        }}
        resizeMode="cover"
        accessibilityLabel="PCB stadium background"
      />

      {/* Light edge scrim only — keep the photo clear */}
      <LinearGradient
        colors={['rgba(0,0,0,0.15)', 'transparent', 'transparent', 'rgba(0,0,0,0.25)']}
        locations={[0, 0.18, 0.55, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { minHeight: height }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          bounces={false}
        >
          {/* Empty hero so baked-in PCB branding stays readable (no overlapping title) */}
          <View style={[styles.brandHeader, { minHeight: heroHeight, paddingTop: insets.top }]}>
            <View style={styles.brandSpacer} />
            <View style={styles.taglineRow}>
              <View style={styles.taglineLine} />
              <Text style={styles.tagline}>Smart Workforce. Stronger PCB.</Text>
              <View style={styles.taglineLine} />
            </View>
          </View>

          <View
            style={[
              styles.sheet,
              {
                minHeight: sheetMinHeight,
                paddingBottom: 28 + insets.bottom,
              },
            ]}
          >
            <View style={styles.lockBadge}>
              <Ionicons name="lock-closed" size={22} color={LOGIN_GREEN} />
            </View>
            <Text style={styles.loginTitle}>Login</Text>
            <Text style={styles.loginSubtitle}>
              Access your account to manage your tasks and attendance.
            </Text>

            <View style={styles.field}>
              <Ionicons name="mail-outline" size={22} color={ICON} style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Email"
                placeholderTextColor={HINT}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="username"
                returnKeyType="next"
              />
            </View>

            <View style={styles.field}>
              <Ionicons name="lock-closed-outline" size={22} color={ICON} style={styles.fieldIcon} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={HINT}
                secureTextEntry={obscurePassword}
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={() => void onSubmit()}
              />
              <Pressable
                onPress={() => setObscurePassword((v) => !v)}
                hitSlop={10}
                accessibilityLabel={obscurePassword ? 'Show password' : 'Hide password'}
              >
                <Ionicons
                  name={obscurePassword ? 'eye-outline' : 'eye-off-outline'}
                  size={22}
                  color={ICON}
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
                  {remember ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
                </View>
                <Text style={styles.rememberText}>Remember Me</Text>
              </Pressable>
              <Text style={styles.forgot}>Forgot Password?</Text>
            </View>

            <Pressable
              onPress={() => void onSubmit()}
              disabled={busy}
              style={({ pressed }) => [styles.loginBtnWrap, pressed && !busy ? styles.pressed : null]}
            >
              <LinearGradient
                colors={['#00695C', '#0A4A62', '#12304A']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.loginBtn}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.loginBtnText}>Login</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </Pressable>

            <View style={styles.versionRow}>
              <View style={styles.versionLine} />
              <Text style={styles.version}>Version: 1.0.0</Text>
              <View style={styles.versionLine} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B3D2E',
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    justifyContent: 'space-between',
  },
  brandHeader: {
    paddingHorizontal: 28,
    paddingBottom: 14,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  brandSpacer: {
    flex: 1,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  taglineLine: {
    width: 28,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  tagline: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  sheet: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 28,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
  lockBadge: {
    alignSelf: 'center',
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#E8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  loginTitle: {
    color: LOGIN_GREEN,
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  loginSubtitle: {
    color: HINT,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  field: {
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: FIELD_FILL,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  fieldIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: '#1F1F1F',
    fontSize: 15.5,
    fontWeight: '500',
    paddingVertical: 14,
  },
  error: {
    color: '#B42318',
    fontSize: 13.5,
    textAlign: 'center',
    marginBottom: 8,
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
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: {
    backgroundColor: '#1C9B98',
    borderColor: '#1C9B98',
  },
  rememberText: {
    color: LABEL,
    fontSize: 14.5,
    fontWeight: '500',
  },
  forgot: {
    color: TITLE_GREEN,
    fontSize: 14,
    fontWeight: '600',
  },
  loginBtnWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  loginBtn: {
    height: 56,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.9,
  },
  versionRow: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  versionLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#D7DDE3',
  },
  version: {
    color: HINT,
    fontSize: 12.5,
  },
});
