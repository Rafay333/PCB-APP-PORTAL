export const colors = {
  primary: '#004B23',
  primaryDark: '#00361A',
  primaryLight: '#E8F5EE',
  secondary: '#C5A059',
  secondaryDark: '#A8843F',
  background: '#FFFFFF',
  surface: '#F7F8F7',
  border: '#D7DED9',
  text: '#122018',
  textSecondary: '#5A6B61',
  textInverse: '#FFFFFF',
  danger: '#B42318',
  dangerLight: '#FEE4E2',
  success: '#027A48',
  successLight: '#D1FADF',
  warning: '#B54708',
  warningLight: '#FEF0C7',
  muted: '#98A29C',
} as const;

export type ColorKey = keyof typeof colors;
