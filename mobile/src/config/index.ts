export const config = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  API_HOST: process.env.EXPO_PUBLIC_API_HOST ?? 'http://localhost:4000',
  FACE_RECOGNITION_ENABLED: false,
} as const;
