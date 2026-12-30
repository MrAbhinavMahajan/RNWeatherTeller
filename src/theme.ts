import {scale} from 'react-native-size-matters';

export const COLORS = {
  primary100: '#f2f6ff',
  info200: '#c7e2ff',
  basic800: '#222b45',
  basic900: '#192038',
  black: '#000',
  white: '#FFFFFF',
  lightBlue: '#426DDC',
  semiDarkBlue: '#10194E',
  violet: '#212A6B',
  purple: '#858EC5',
  darkViolet: '#192259',
} as const;

export const APP_THEME_COLOR = COLORS.basic900;

export const HORIZONTAL_GAP = scale(10);

export const VERTICAL_GAP = scale(20);
