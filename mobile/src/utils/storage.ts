import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const ACCESS_KEY = 'pcb_access_token';
const REFRESH_KEY = 'pcb_refresh_token';

const isWeb = Platform.OS === 'web';

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (isWeb) {
    return localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (isWeb) {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  await setItem(ACCESS_KEY, accessToken);
  await setItem(REFRESH_KEY, refreshToken);
}

export async function getAccessToken(): Promise<string | null> {
  return getItem(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return getItem(REFRESH_KEY);
}

export async function clearTokens(): Promise<void> {
  await deleteItem(ACCESS_KEY);
  await deleteItem(REFRESH_KEY);
}

const REMEMBER_KEY = 'pcb_remember_me';
const REMEMBERED_CNIC_KEY = 'pcb_remembered_cnic';
const REMEMBERED_EMAIL_KEY = 'pcb_remembered_email';

export async function getRememberMe(): Promise<{ remember: boolean; cnic: string }> {
  const remember = (await getItem(REMEMBER_KEY)) === '1';
  let cnic = (await getItem(REMEMBERED_CNIC_KEY)) ?? '';
  if (!cnic) {
    cnic = (await getItem(REMEMBERED_EMAIL_KEY)) ?? '';
  }
  return { remember, cnic };
}

export async function setRememberMe(remember: boolean, cnic: string): Promise<void> {
  if (remember) {
    await setItem(REMEMBER_KEY, '1');
    await setItem(REMEMBERED_CNIC_KEY, cnic.trim());
  } else {
    await deleteItem(REMEMBER_KEY);
    await deleteItem(REMEMBERED_CNIC_KEY);
    await deleteItem(REMEMBERED_EMAIL_KEY);
  }
}
