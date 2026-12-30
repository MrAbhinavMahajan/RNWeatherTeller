import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Preferences } from '@/core/domain/preferences';
import { radius, sheet, spacing, type } from '@/core/theme/tokens';

import { usePreferences } from './store';

type Options<K extends keyof Preferences> = readonly (readonly [Preferences[K], string])[];

const TEMPERATURE: Options<'temperatureUnit'> = [
  ['C', '°C'],
  ['F', '°F'],
];
const SPEED: Options<'speedUnit'> = [
  ['kmh', 'km/h'],
  ['mph', 'mph'],
];
const CLOCK: Options<'clock'> = [
  ['12h', '12-hour'],
  ['24h', '24-hour'],
];
const AQI: Options<'aqiScale'> = [
  ['us', 'US'],
  ['eu', 'EU'],
  ['india', 'India'],
];
const LENS: Options<'lens'> = [
  ['general', 'General'],
  ['runner', 'Runner'],
  ['commuter', 'Commuter'],
  ['photographer', 'Photographer'],
];

interface SettingProps<K extends keyof Preferences> {
  title: string;
  hint?: string;
  field: K;
  options: Options<K>;
}

function Setting<K extends keyof Preferences>({ title, hint, field, options }: SettingProps<K>) {
  const selected = usePreferences((state) => state[field]);
  const update = usePreferences((state) => state.update);

  return (
    <View style={styles.setting}>
      <Text style={[type.label, styles.text]}>{title}</Text>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {options.map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected: value === selected }}
            onPress={() => update({ [field]: value })}
            style={[styles.option, value === selected && styles.optionSelected]}>
            <Text style={[type.label, value === selected ? styles.textSelected : styles.text]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {hint && <Text style={[styles.hint, styles.text]}>{hint}</Text>}
    </View>
  );
}

export function SettingsSheet() {
  return (
    <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
      <Setting title="Temperature" field="temperatureUnit" options={TEMPERATURE} />
      <Setting title="Wind speed" field="speedUnit" options={SPEED} />
      <Setting title="Time" field="clock" options={CLOCK} />
      <Setting
        title="Air quality scale"
        hint="The India value is an estimate from PM2.5 and PM10 only."
        field="aqiScale"
        options={AQI}
      />
      <Setting
        title="Lifestyle lens"
        hint="Moves the cards for your activity to the top."
        field="lens"
        options={LENS}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: sheet.surface },
  content: { padding: spacing.md, gap: spacing.md },
  setting: { gap: spacing.xs },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  option: {
    minHeight: spacing.xl,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: sheet.field,
  },
  optionSelected: { backgroundColor: sheet.ink },
  text: { color: sheet.ink },
  textSelected: { color: sheet.surface },
  hint: { fontSize: 12, lineHeight: 16 },
});
