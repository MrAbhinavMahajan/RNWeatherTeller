export type Language = 'en' | 'hi' | 'ar';
export type TemperatureUnit = 'c' | 'f';
export type WindUnit = 'kmh' | 'mph' | 'ms' | 'kn';
export type PrecipUnit = 'mm' | 'in';
export type PressureUnit = 'hpa' | 'inhg' | 'mmhg';
export type AqiStandard = 'us_epa' | 'in_naqi' | 'eu_eaqi';
export type LifestyleLens = 'general' | 'runner' | 'commuter' | 'photographer';

export interface Settings {
  language: 'system' | Language;
  units: {
    temp: 'auto' | TemperatureUnit;
    wind: WindUnit;
    precip: PrecipUnit;
    pressure: PressureUnit;
    timeFormat: 'system' | '12h' | '24h';
  };
  aqiStandard: 'auto' | AqiStandard;
  lifestyleLens: LifestyleLens;
  summaryStyle: 'concise' | 'detailed';
  atmosphere: { shaders: 'auto' | 'on' | 'static'; parallax: boolean; haptics: boolean };
  notifications: { morningBriefing: boolean; morningTime: string; rainAlerts: boolean; severeAlerts: boolean };
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'system',
  units: { temp: 'auto', wind: 'kmh', precip: 'mm', pressure: 'hpa', timeFormat: 'system' },
  aqiStandard: 'auto',
  lifestyleLens: 'general',
  summaryStyle: 'concise',
  atmosphere: { shaders: 'auto', parallax: true, haptics: true },
  notifications: { morningBriefing: false, morningTime: '07:00', rainAlerts: false, severeAlerts: false },
};

/** What the device reports. Null = the device does not say. */
export interface DeviceLocale {
  languageCode: string | null;
  regionCode: string | null;
  temperatureUnit: 'celsius' | 'fahrenheit' | null;
  uses24hourClock: boolean | null;
}

/** Settings with each `auto` and `system` value replaced by a concrete value. */
export interface ResolvedSettings {
  language: Language;
  temp: TemperatureUnit;
  wind: WindUnit;
  hour12: boolean;
  aqiStandard: AqiStandard;
}
