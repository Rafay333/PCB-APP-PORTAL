export const config = {
  apiBaseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1',
  brand: {
    primary: '#004B23',
    accent: '#C5A059',
  },
} as const;
