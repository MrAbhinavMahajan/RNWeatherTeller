import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {moderateScale} from 'react-native-size-matters';
import Icon from 'react-native-vector-icons/Ionicons';
import type {RootStackParamList} from '../App';
import {COLORS, HORIZONTAL_GAP} from '../theme';
import {useAnnouncement} from '../useAnnouncement';
import {City, searchCities} from '../weatherApi';

const MIN_SEARCH_LENGTH = 2;
const SEARCH_DELAY_MS = 300;

type Props = NativeStackScreenProps<RootStackParamList, 'Search'>;

type SearchState = {cities: City[]; hint?: string};

/** Searches after the user stops typing. A new keystroke cancels the old request. */
function useCitySearch(text: string): SearchState {
  const [state, setState] = useState<SearchState>({cities: []});
  const query = text.trim();

  useEffect(() => {
    if (query.length < MIN_SEARCH_LENGTH) {
      setState({cities: []});
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState(({cities}) => ({cities, hint: 'Searching…'}));
      searchCities(query, controller.signal)
        .then(cities =>
          setState({
            cities,
            hint: cities.length ? undefined : `No city matches "${query}".`,
          }),
        )
        .catch(() => {
          if (!controller.signal.aborted) {
            setState({
              cities: [],
              hint: "Couldn't search. Check your internet connection.",
            });
          }
        });
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return state;
}

type RowProps = {
  icon: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
};

const Row = ({icon, title, subtitle, onPress}: RowProps) => (
  <TouchableOpacity
    accessibilityRole="button"
    style={styles.row}
    onPress={onPress}>
    <Icon name={icon} size={22} color={COLORS.black} />
    <View style={styles.rowText}>
      <Text style={styles.rowTitle}>{title}</Text>
      {!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
    </View>
  </TouchableOpacity>
);

const SearchScreen = ({navigation}: Props) => {
  const [text, setText] = useState('');
  const {cities, hint} = useCitySearch(text);
  useAnnouncement(
    hint ?? (cities.length ? `${cities.length} cities found` : undefined),
  );

  const showWeather = (city?: City) => navigation.navigate('Home', {city});

  return (
    <View style={styles.screen}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.back}
        onPress={navigation.goBack}>
        <Icon name="md-chevron-back" size={30} color={COLORS.black} />
        <Text style={styles.backTitle}>Change city</Text>
      </TouchableOpacity>

      <TextInput
        accessibilityLabel="Search for a city"
        autoFocus
        autoCorrect={false}
        clearButtonMode="while-editing"
        placeholder="Search for a city"
        placeholderTextColor={COLORS.basic800}
        returnKeyType="search"
        style={styles.input}
        value={text}
        onChangeText={setText}
      />

      <FlatList
        data={cities}
        keyExtractor={city => `${city.latitude},${city.longitude}`}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Row
            icon="md-locate"
            title="Use my location"
            onPress={() => showWeather()}
          />
        }
        renderItem={({item}) => (
          <Row
            icon="md-location-outline"
            title={item.name}
            subtitle={item.region}
            onPress={() => showWeather(item)}
          />
        )}
        ListFooterComponent={
          hint ? <Text style={styles.hint}>{hint}</Text> : null
        }
      />
    </View>
  );
};

export default SearchScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 44,
    marginVertical: HORIZONTAL_GAP,
    paddingRight: HORIZONTAL_GAP,
  },
  backTitle: {
    fontSize: moderateScale(18),
    fontWeight: '700',
    color: COLORS.black,
  },
  input: {
    minHeight: 44,
    marginHorizontal: HORIZONTAL_GAP,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    color: COLORS.black,
    fontSize: moderateScale(16),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: HORIZONTAL_GAP,
  },
  rowText: {
    marginLeft: 12,
  },
  rowTitle: {
    fontSize: moderateScale(16),
    color: COLORS.black,
  },
  rowSubtitle: {
    fontSize: moderateScale(13),
    color: COLORS.basic800,
  },
  hint: {
    fontSize: moderateScale(15),
    color: COLORS.basic800,
    padding: HORIZONTAL_GAP,
  },
});
