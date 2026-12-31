import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { geocodingProvider } from '@core/api/provider';
import type { GeoLocation } from '@core/domain/weather';
import { useType } from '@core/i18n/typography';
import { radius, sheet, spacing } from '@core/theme/tokens';
import { useResolvedSettings } from '@core/settings/useFormattedWeather';

import { CityRow, IconButton, useCityLabels } from './CityRow';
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

export function CitySheet() {
  const type = useType();
  const { t } = useTranslation();
  const { language } = useResolvedSettings();
  const labelsOf = useCityLabels();
  const { cities, add, addGpsCity, remove, move, setActive } = useLocations();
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
      const place = await getCurrentCity('tap');
      if (place) {
        addGpsCity(place.city, place.region);
        router.back();
      } else {
        setNotice(t('cities.permissionOff'));
      }
    } catch {
      setNotice(t('cities.locationUnavailable'));
    }
  };

  return (
    <ScrollView
      style={styles.sheet}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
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
          {search.isError && (
            <Text style={[type.label, styles.text]}>{t('cities.searchUnavailable')}</Text>
          )}
          {search.data?.length === 0 && (
            <Text style={[type.label, styles.text]}>{t('cities.noResult')}</Text>
          )}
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
          {cities
            .map((city) => ({ city, name: labelsOf(city).name }))
            .map(({ city, name }) => (
              <CityRow
                key={city.id}
                city={city}
                onPress={() => {
                  setActive(city.id);
                  router.back();
                }}
              >
                <IconButton
                  label={t('cities.moveUp', { city: name })}
                  glyph="↑"
                  onPress={() => move(city.id, -1)}
                />
                <IconButton
                  label={t('cities.moveDown', { city: name })}
                  glyph="↓"
                  onPress={() => move(city.id, 1)}
                />
                <IconButton
                  label={t('cities.delete', { city: name })}
                  glyph="✕"
                  onPress={() => remove(city.id)}
                />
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
    minHeight: spacing.xl,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xs,
    borderRadius: radius.card,
    backgroundColor: sheet.field,
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: spacing.xxl },
});
