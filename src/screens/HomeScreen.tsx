import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {moderateScale} from 'react-native-size-matters';
import type {RootStackParamList} from '../App';
import {WeatherReport} from '../components/WeatherReport';
import {APP_THEME_COLOR, COLORS} from '../theme';
import {useAnnouncement} from '../useAnnouncement';
import {useDeviceLocation} from '../useDeviceLocation';
import {useWeather} from '../useWeather';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

type Action = {label: string; onPress: () => void};

const Button = ({label, onPress}: Action) => (
  <TouchableOpacity
    accessibilityRole="button"
    style={styles.button}
    onPress={onPress}>
    <Text style={styles.buttonLabel}>{label}</Text>
  </TouchableOpacity>
);

type EmptyStateProps = {
  title: string;
  message: string;
  primary: Action;
  secondary?: Action;
};

const EmptyState = ({title, message, primary, secondary}: EmptyStateProps) => {
  useAnnouncement(`${title}. ${message}`);

  return (
    <View style={styles.emptyState}>
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {title}
      </Text>
      <Text style={styles.emptyMessage}>{message}</Text>
      <Button {...primary} />
      {secondary && (
        <Text
          accessibilityRole="button"
          style={styles.secondaryAction}
          onPress={secondary.onPress}>
          {secondary.label}
        </Text>
      )}
    </View>
  );
};

const HomeScreen = ({navigation, route}: Props) => {
  const city = route.params?.city;
  const device = useDeviceLocation(!city);
  const {weather, failed, loading, reload} = useWeather(
    city ?? device.coordinates,
  );

  const search: Action = {
    label: 'Search for a city',
    onPress: () => navigation.navigate('Search'),
  };

  let body = (
    <ActivityIndicator
      accessibilityLabel="Loading the weather"
      size="large"
      color={COLORS.info200}
    />
  );
  if (weather) {
    body = (
      <WeatherReport
        weather={weather}
        refreshing={loading}
        refreshFailed={failed}
        onRefresh={reload}
      />
    );
  } else if (failed) {
    body = (
      <EmptyState
        title="Couldn't load the weather"
        message="Check your internet connection."
        primary={{label: 'Try again', onPress: reload}}
      />
    );
  } else if (!city && device.permission === 'denied') {
    body = (
      <EmptyState
        title="Location is off"
        message="Search for a city, or allow location access in Settings."
        primary={search}
        secondary={{label: 'Open Settings', onPress: Linking.openSettings}}
      />
    );
  } else if (!city && device.failed) {
    body = (
      <EmptyState
        title="Couldn't find your location"
        message="Move to a place with a clear view of the sky, or search for a city."
        primary={{label: 'Try again', onPress: device.retry}}
        secondary={search}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text
          accessibilityRole="header"
          style={styles.headerLabel}
          numberOfLines={1}>
          {weather?.placeName ?? 'Weather'}
        </Text>
        <Button label="Change city" onPress={search.onPress} />
      </View>
      <View style={styles.body}>{body}</View>
    </View>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: APP_THEME_COLOR,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: APP_THEME_COLOR,
  },
  headerLabel: {
    flex: 1,
    fontSize: moderateScale(20),
    fontWeight: '500',
    color: COLORS.white,
    paddingRight: 15,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    backgroundColor: COLORS.violet,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  buttonLabel: {
    fontSize: moderateScale(16),
    fontWeight: '500',
    color: COLORS.info200,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: APP_THEME_COLOR,
  },
  emptyTitle: {
    fontSize: moderateScale(20),
    fontWeight: '500',
    color: COLORS.white,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: moderateScale(16),
    color: COLORS.primary100,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  secondaryAction: {
    fontSize: moderateScale(16),
    color: COLORS.info200,
    padding: 16,
  },
});
