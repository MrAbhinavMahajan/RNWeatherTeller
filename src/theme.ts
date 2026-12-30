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

export const BACKGROUND_IMAGE = {
  uri: 'https://img.freepik.com/free-photo/sunshine-clouds-sky-during-morning-background-blue-white-pastel-heaven-soft-focus-lens-flare-sunlight-abstract-blurred-cyan-gradient-peaceful-nature-open-view-out-windows-beautiful-summer-spring_1253-1092.jpg?w=1480&t=st=1667113686~exp=1667114286~hmac=8ff828c07b3526b0bc380c1f03aca12bd80334e098bc5425005708df69c03a98',
};
