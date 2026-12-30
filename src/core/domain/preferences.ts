export type TemperatureUnit = 'C' | 'F';
export type SpeedUnit = 'kmh' | 'mph';
export type ClockFormat = '12h' | '24h';
export type AqiScale = 'us' | 'eu' | 'india';
export type LifestyleLens = 'general' | 'runner' | 'commuter' | 'photographer';

export interface Preferences {
  temperatureUnit: TemperatureUnit;
  speedUnit: SpeedUnit;
  clock: ClockFormat;
  aqiScale: AqiScale;
  lens: LifestyleLens;
}

export const DEFAULT_PREFERENCES: Preferences = {
  temperatureUnit: 'C',
  speedUnit: 'kmh',
  clock: '12h',
  aqiScale: 'us',
  lens: 'general',
};
