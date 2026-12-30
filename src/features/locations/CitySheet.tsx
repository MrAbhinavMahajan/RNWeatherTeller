import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { geocodingProvider } from '@/core/api/provider';
import type { GeoLocation } from '@/core/domain/weather';
import { radius, sheet, spacing, type } from '@/core/theme/tokens';

import { useResolvedSettings } from '@/features/settings/useFormattedWeather';

import { getCurrentCity } from './currentLocation';
import { useLocations } from './store';

const SEARCH_DELAY_MS = 300;
/** Open-Meteo returns no result for a shorter name. */
const MIN_QUERY_LENGTH = 2;

function useDebounced(value: string): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

function IconButton({ label, glyph, onPress }: { label: string; glyph: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.iconButton}>
      <Text style={[type.body, styles.text]}>{glyph}</Text>
    </Pressable>
  );
}

/** The GPS city has no stored text. Its labels follow the active language. */
function useCityLabels() {
  const { t } = useTranslation();
  return (city: GeoLocation) => ({
    name: city.name || t('cities.myLocation'),
    detail: city.id === 'gps' ? t('cities.currentLocation') : city.detail,
  });
}

function CityRow({ city, onPress, children }: { city: GeoLocation; onPress: () => void; children?: React.ReactNode }) {
  const { name, detail } = useCityLabels()(city);
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.rowText}>
        <Text style={[type.body, styles.text]}>{name}</Text>
        {detail !== '' && <Text style={[type.label, styles.text]}>{detail}</Text>}
      </Pressable>
      {children}
    </View>
  );
}

export function CitySheet() {
  const { t } = useTranslation();
  const { language } = useResolvedSettings();
  const labelsOf = useCityLabels();
  const { cities, add, remove, move, setActive } = useLocations();
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const query = useDebounced(text.trim());
  const searching = query.length >= MIN_QUERY_LENGTH;

  const search = useQuery({
    queryKey: ['geocoding', query, language],
    queryFn: ({ signal }) => geocodingProvider.search(query, language, signal),
    enabled: searching,
  });

  const show = (city: GeoLocation) => {
    add(city);
    router.back();
  };
  const addMyLocation = async () => {
    setNotice(t('cities.finding'));
    try {
      const city = await getCurrentCity();
      if (city) {
        show(city);
      } else {
        setNotice(t('cities.permissionOff'));
      }
    } catch {
      setNotice(t('cities.locationUnavailable'));
    }
  };

  return (
    <ScrollView style={styles.sheet} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t('cities.search')}
        placeholderTextColor="rgba(255,255,255,0.72)"
        accessibilityLabel={t('cities.search')}
        autoCorrect={false}
        returnKeyType="search"
        style={[type.body, styles.text, styles.search]}
      />

      {searching ? (
        <>
          {search.isError && <Text style={[type.label, styles.text]}>{t('cities.searchUnavailable')}</Text>}
          {search.data?.length === 0 && <Text style={[type.label, styles.text]}>{t('cities.noResult')}</Text>}
          {search.data?.map((city) => (
            <CityRow key={city.id} city={city} onPress={() => show(city)} />
          ))}
        </>
      ) : (
        <>
          <Pressable accessibilityRole="button" onPress={addMyLocation} style={styles.row}>
            <Text style={[type.body, styles.text]}>{t('cities.useMyLocation')}</Text>
          </Pressable>
          {notice && <Text style={[type.label, styles.text]}>{notice}</Text>}
          {cities.map((city) => ({ city, name: labelsOf(city).name })).map(({ city, name }) => (
            <CityRow
              key={city.id}
              city={city}
              onPress={() => {
                setActive(city.id);
                router.back();
              }}>
              <IconButton label={t('cities.moveUp', { city: name })} glyph="↑" onPress={() => move(city.id, -1)} />
              <IconButton label={t('cities.moveDown', { city: name })} glyph="↓" onPress={() => move(city.id, 1)} />
              <IconButton label={t('cities.delete', { city: name })} glyph="✕" onPress={() => remove(city.id)} />
            </CityRow>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: sheet.surface },
  content: { padding: spacing.md, gap: spacing.xs },
  text: { color: sheet.ink },
  search: {
    height: spacing.xl,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    borderRadius: radius.card,
    backgroundColor: sheet.field,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: spacing.xxl },
  rowText: { flex: 1, justifyContent: 'center', minHeight: spacing.xxl },
  iconButton: { width: spacing.xl, height: spacing.xl, alignItems: 'center', justifyContent: 'center' },
});
