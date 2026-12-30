import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { geocodingProvider } from '@/core/api/provider';
import type { GeoLocation } from '@/core/domain/weather';
import { radius, sheet, spacing, type } from '@/core/theme/tokens';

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

function CityRow({ city, onPress, children }: { city: GeoLocation; onPress: () => void; children?: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" onPress={onPress} style={styles.rowText}>
        <Text style={[type.body, styles.text]}>{city.name}</Text>
        {city.detail !== '' && <Text style={[type.label, styles.text]}>{city.detail}</Text>}
      </Pressable>
      {children}
    </View>
  );
}

export function CitySheet() {
  const { cities, add, remove, move, setActive } = useLocations();
  const [text, setText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const query = useDebounced(text.trim());
  const searching = query.length >= MIN_QUERY_LENGTH;

  const search = useQuery({
    queryKey: ['geocoding', query],
    queryFn: ({ signal }) => geocodingProvider.search(query, signal),
    enabled: searching,
  });

  const show = (city: GeoLocation) => {
    add(city);
    router.back();
  };
  const addMyLocation = async () => {
    setNotice('Finding your location…');
    try {
      const city = await getCurrentCity();
      if (city) {
        show(city);
      } else {
        setNotice('Location permission is off. Turn it on in Settings.');
      }
    } catch {
      setNotice('Your location is not available.');
    }
  };

  return (
    <ScrollView style={styles.sheet} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Search for a city"
        placeholderTextColor="rgba(255,255,255,0.72)"
        accessibilityLabel="Search for a city"
        autoCorrect={false}
        returnKeyType="search"
        style={[type.body, styles.text, styles.search]}
      />

      {searching ? (
        <>
          {search.isError && <Text style={[type.label, styles.text]}>Search is not available.</Text>}
          {search.data?.length === 0 && <Text style={[type.label, styles.text]}>No city found.</Text>}
          {search.data?.map((city) => (
            <CityRow key={city.id} city={city} onPress={() => show(city)} />
          ))}
        </>
      ) : (
        <>
          <Pressable accessibilityRole="button" onPress={addMyLocation} style={styles.row}>
            <Text style={[type.body, styles.text]}>Use my location</Text>
          </Pressable>
          {notice && <Text style={[type.label, styles.text]}>{notice}</Text>}
          {cities.map((city) => (
            <CityRow
              key={city.id}
              city={city}
              onPress={() => {
                setActive(city.id);
                router.back();
              }}>
              <IconButton label={`Move ${city.name} up`} glyph="↑" onPress={() => move(city.id, -1)} />
              <IconButton label={`Move ${city.name} down`} glyph="↓" onPress={() => move(city.id, 1)} />
              <IconButton label={`Delete ${city.name}`} glyph="✕" onPress={() => remove(city.id)} />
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
