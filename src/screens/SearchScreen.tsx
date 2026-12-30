import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {
  Alert,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import {GooglePlacesAutocomplete} from 'react-native-google-places-autocomplete';
import {moderateScale} from 'react-native-size-matters';
import Icon from 'react-native-vector-icons/Ionicons';
import type {RootStackParamList} from '../App';
import {GOOGLE_PLACES_API_KEY} from '../config';
import {BACKGROUND_IMAGE, COLORS, HORIZONTAL_GAP} from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Search'>;

const NoResults = () => (
  <Text style={styles.noResults}>No results were found</Text>
);

const SearchScreen = ({navigation}: Props) => (
  <ImageBackground source={BACKGROUND_IMAGE} style={styles.screen}>
    <TouchableOpacity
      activeOpacity={1}
      style={styles.back}
      onPress={navigation.goBack}>
      <Icon name="md-chevron-back" size={30} />
      <Text style={styles.backTitle}>Change City</Text>
    </TouchableOpacity>

    <GooglePlacesAutocomplete
      fetchDetails
      autoFillOnNotFound
      enablePoweredByContainer={false}
      placeholder="Search Address"
      query={{key: GOOGLE_PLACES_API_KEY, language: 'en'}}
      onPress={(_place, details) => {
        const location = details?.geometry.location;
        if (location) {
          navigation.navigate('Home', {
            latitude: location.lat,
            longitude: location.lng,
          });
        }
      }}
      onFail={error => Alert.alert('Search failed', String(error))}
      listEmptyComponent={NoResults}
      listUnderlayColor={COLORS.black}
      textInputProps={{placeholderTextColor: COLORS.black}}
      styles={autocompleteStyles}
    />
  </ImageBackground>
);

export default SearchScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: HORIZONTAL_GAP,
  },
  backTitle: {
    fontSize: moderateScale(18),
    fontWeight: '700',
  },
  noResults: {
    color: COLORS.black,
    paddingHorizontal: HORIZONTAL_GAP,
  },
});

const autocompleteStyles = {
  container: {paddingHorizontal: HORIZONTAL_GAP},
  textInput: {color: COLORS.black},
  description: {color: COLORS.black, fontSize: moderateScale(16)},
  predefinedPlacesDescription: {color: COLORS.black},
};
