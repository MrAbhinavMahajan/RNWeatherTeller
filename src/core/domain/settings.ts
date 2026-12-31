/** Languages that have a dictionary. */
export const LANGUAGES = ['en', 'hi', 'kn', 'de', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];
/** `pseudo` is a development mode that shows layout overflow. */
export type UiLanguage = Language | 'pseudo';
export type TemperatureUnit = 'c' | 'f';
export type WindUnit = 'kmh' | 'mph' | 'ms' | 'kn';
export type PrecipUnit = 'mm' | 'in';
export type PressureUnit = 'hpa' | 'inhg' | 'mmhg';
export type AqiStandard = 'us_epa' | 'in_naqi' | 'eu_eaqi';
export type LifestyleLens = 'general' | 'runner' | 'commuter' | 'photographer';

export interface Settings {
  language: 'system' | UiLanguage;
  units: {
    temp: 'auto' | TemperatureUnit;
    wind: 'auto' | WindUnit;
    precip: PrecipUnit;
    pressure: PressureUnit;
    timeFormat: 'system' | '12h' | '24h';
  };
  aqiStandard: 'auto' | AqiStandard;
  lifestyleLens: LifestyleLens;
  summaryStyle: 'concise' | 'detailed';
  atmosphere: { shaders: 'auto' | 'on' | 'static'; parallax: boolean; haptics: boolean };
  notifications: {
    morningBriefing: boolean;
    morningTime: string;
    rainAlerts: boolean;
    severeAlerts: boolean;
  };
  /** ISO 3166-2 regions where the user closed the language suggestion. */
  dismissedRegions: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  units: { temp: 'auto', wind: 'auto', precip: 'mm', pressure: 'hpa', timeFormat: 'system' },
  aqiStandard: 'auto',
  lifestyleLens: 'general',
  summaryStyle: 'concise',
  atmosphere: { shaders: 'auto', parallax: true, haptics: true },
  notifications: {
    morningBriefing: false,
    morningTime: '07:00',
    rainAlerts: false,
    severeAlerts: false,
  },
  dismissedRegions: [],
};

/** What the device reports. Null = the device does not say. */
export interface DeviceLocale {
  /** In the order of preference that the user set in the OS. */
  languageCodes: string[];
  regionCode: string | null;
  temperatureUnit: 'celsius' | 'fahrenheit' | null;
  uses24hourClock: boolean | null;
}

/** Settings with each `auto` and `system` value replaced by a concrete value. */
export interface ResolvedSettings {
  uiLanguage: UiLanguage;
  /** The real language behind `uiLanguage`. */
  language: Language;
  /** ISO 3166-1 region of the device. It selects formats and units, never the language. */
  regionCode: string | null;
  /** BCP 47 tag for `Intl`: UI language + device region, for example `en-IN`. */
  formatLocale: string;
  temp: TemperatureUnit;
  wind: WindUnit;
  hour12: boolean;
  aqiStandard: AqiStandard;
}
