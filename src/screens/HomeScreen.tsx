import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {moderateScale} from 'react-native-size-matters';
import type {RootStackParamList} from '../App';
import {WeatherReport} from '../components/WeatherReport';
import {APP_THEME_COLOR, BACKGROUND_IMAGE, COLORS} from '../theme';
import {useDeviceLocation} from '../useDeviceLocation';
import {useWeather} from '../useWeather';

const MENU_BARS = require('../assets/MenuBars.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const Notice = ({text}: {text: string}) => (
  <View style={styles.centered}>
    <Text style={styles.notice}>{text}</Text>
  </View>
);

const Header = ({onSelectCity}: {onSelectCity: () => void}) => (
  <View style={styles.header}>
    <View style={styles.headerTitle}>
      <View style={styles.menuBars}>
        <Image source={MENU_BARS} />
      </View>
      <Text style={styles.headerLabel}>Weather</Text>
    </View>

    <TouchableOpacity style={styles.selectCity} onPress={onSelectCity}>
      <Text style={styles.selectCityLabel}>Select City</Text>
    </TouchableOpacity>
  </View>
);

const HomeScreen = ({navigation, route}: Props) => {
  const selectedCity = route.params;
  const device = useDeviceLocation(!selectedCity);
  const {weather, error = device.error} = useWeather(
    selectedCity ?? device.coordinates,
  );

  if (device.permission === 'checking') {
    return <Notice text="Loading..." />;
  }
  if (device.permission !== 'granted') {
    return (
      <Notice text="Permissions not granted, please go to settings and enable it" />
    );
  }

  let body = <ActivityIndicator size="large" color={COLORS.info200} />;
  if (weather) {
    body = <WeatherReport weather={weather} />;
  } else if (error) {
    body = <Notice text={error} />;
  }

  return (
    <View style={styles.screen}>
      <Header onSelectCity={() => navigation.navigate('Search')} />
      <ImageBackground source={BACKGROUND_IMAGE} style={styles.centered}>
        {body}
      </ImageBackground>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: APP_THEME_COLOR,
  },
  notice: {
    color: COLORS.white,
    textAlign: 'center',
    padding: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    justifyContent: 'space-between',
    backgroundColor: APP_THEME_COLOR,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuBars: {
    backgroundColor: COLORS.violet,
    height: 50,
    aspectRatio: 1,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLabel: {
    fontSize: moderateScale(20),
    fontWeight: '500',
    color: COLORS.white,
    padding: 15,
  },
  selectCity: {
    width: 100,
    aspectRatio: 90 / 32,
    backgroundColor: COLORS.violet,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  selectCityLabel: {
    fontSize: moderateScale(16),
    fontWeight: '500',
    color: COLORS.lightBlue,
  },
});
