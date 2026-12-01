const offline =
  process.env.EXPO_PUBLIC_OFFLINE_UI_ONLY === 'true' ||
  process.env.EXPO_PUBLIC_OFFLINE_UI_ONLY === '1';

/** Skip API login and open the app — default on until portal/API is ready. Set EXPO_PUBLIC_BYPASS_LOGIN=false to use CNIC auth. */
const bypassLogin =
  process.env.EXPO_PUBLIC_BYPASS_LOGIN === 'false' ||
  process.env.EXPO_PUBLIC_BYPASS_LOGIN === '0'
    ? false
    : true;

export const config = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  API_HOST: process.env.EXPO_PUBLIC_API_HOST ?? 'http://localhost:4000',
  /** Server ML verify — enrollment photos upload even when false (SmartSWM manual path). */
  FACE_RECOGNITION_ENABLED:
    process.env.EXPO_PUBLIC_FACE_RECOGNITION_ENABLED === 'true' ||
    process.env.EXPO_PUBLIC_FACE_RECOGNITION_ENABLED === '1',
  /** Screens-only mode: no backend HTTP calls. */
  OFFLINE_UI_ONLY: offline,
  /** Login button enters app without calling the API (temporary). */
  BYPASS_LOGIN: bypassLogin || offline,
} as const;