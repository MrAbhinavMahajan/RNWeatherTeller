import React from 'react';
import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {moderateScale, scale, verticalScale} from 'react-native-size-matters';
import {COLORS, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';
import {formatDate, formatTime, useCurrentMinute, weekday} from '../time';
import {useAnnouncement} from '../useAnnouncement';
import type {DailyForecast, Weather} from '../weatherApi';

const iconSource = (icon: string) => ({
  uri: `https://openweathermap.org/img/wn/${icon}@4x.png`,
});

const formatDegrees = (celsius: number) => `${Math.round(celsius)}°`;

/** Shows the local time of the place, not the time of the device. */
const Clock = ({utcOffsetSeconds}: {utcOffsetSeconds: number}) => {
  const now = useCurrentMinute();
  return (
    <View style={styles.clock}>
      <Text style={styles.time}>{formatTime(now, utcOffsetSeconds)}</Text>
      <Text style={styles.date}>{formatDate(now, utcOffsetSeconds)}</Text>
    </View>
  );
};

const Detail = ({title, value}: {title: string; value: string}) => (
  <View style={styles.detail}>
    <Text style={styles.detailTitle}>{title}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const CurrentConditions = ({weather}: {weather: Weather}) => {
  const {utcOffsetSeconds} = weather;

  return (
    <View style={styles.currentConditions}>
      <View style={styles.row}>
        <Clock utcOffsetSeconds={utcOffsetSeconds} />
        <View
          accessible
          accessibilityLabel={`${weather.condition}, ${Math.round(
            weather.celsius,
          )} degrees Celsius`}
          style={styles.currentCard}>
          <Image
            source={iconSource(weather.icon)}
            style={styles.currentIcon}
            resizeMode="contain"
          />
          <Text style={styles.currentTemperature}>
            {formatDegrees(weather.celsius)}C
          </Text>
          <Text style={styles.currentCondition}>{weather.condition}</Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail title="Humidity" value={`${weather.humidityPercent}%`} />
        <Detail title="Pressure" value={`${weather.pressureHpa} hPa`} />
        <Detail
          title="Sunrise"
          value={formatTime(weather.sunriseUnixSeconds, utcOffsetSeconds)}
        />
        <Detail
          title="Sunset"
          value={formatTime(weather.sunsetUnixSeconds, utcOffsetSeconds)}
        />
      </View>
    </View>
  );
};

type ForecastRowProps = {
  forecast: DailyForecast;
  day: string;
  highlighted: boolean;
};

const ForecastRow = ({forecast, day, highlighted}: ForecastRowProps) => (
  <View
    accessible
    accessibilityLabel={`${day}, ${forecast.condition}, high ${Math.round(
      forecast.maxCelsius,
    )} degrees, low ${Math.round(forecast.minCelsius)} degrees`}
    style={[styles.forecastRow, highlighted && styles.forecastRowHighlighted]}>
    <Text style={styles.forecastDay}>{day}</Text>
    <Image
      source={iconSource(forecast.icon)}
      style={styles.forecastIcon}
      resizeMode="contain"
    />
    <Text style={styles.forecastCondition}>{forecast.condition}</Text>
    <Text style={styles.forecastMax}>
      ↑ {formatDegrees(forecast.maxCelsius)}
    </Text>
    <Text style={styles.forecastMin}>
      ↓ {formatDegrees(forecast.minCelsius)}
    </Text>
  </View>
);

const REFRESH_FAILED = "Couldn't refresh the weather. Tap to try again.";

const RefreshFailedNotice = ({onRetry}: {onRetry: () => void}) => {
  useAnnouncement(REFRESH_FAILED);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      style={styles.refreshFailed}
      onPress={onRetry}>
      <Text style={styles.refreshFailedText}>{REFRESH_FAILED}</Text>
    </TouchableOpacity>
  );
};

type WeatherReportProps = {
  weather: Weather;
  refreshing: boolean;
  refreshFailed: boolean;
  onRefresh: () => void;
};

export const WeatherReport = ({
  weather,
  refreshing,
  refreshFailed,
  onRefresh,
}: WeatherReportProps) => (
  <View style={styles.container}>
    {refreshFailed && <RefreshFailedNotice onRetry={onRefresh} />}
    <CurrentConditions weather={weather} />
    <FlatList
      style={styles.forecastList}
      data={weather.daily}
      keyExtractor={forecast => String(forecast.unixSeconds)}
      renderItem={({item, index}) => (
        <ForecastRow
          forecast={item}
          day={weekday(item.unixSeconds, weather.utcOffsetSeconds)}
          highlighted={index % 2 === 0}
        />
      )}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.info200}
        />
      }
      showsVerticalScrollIndicator={false}
    />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
  },
  currentConditions: {
    paddingHorizontal: HORIZONTAL_GAP,
    paddingVertical: VERTICAL_GAP,
  },
  clock: {
    flex: 1,
  },
  time: {
    fontSize: moderateScale(35),
    color: COLORS.white,
    fontWeight: '300',
  },
  date: {
    fontSize: moderateScale(25),
    color: COLORS.white,
    fontWeight: '500',
    marginBottom: VERTICAL_GAP,
  },
  currentCard: {
    marginLeft: scale(10),
    marginBottom: VERTICAL_GAP,
    alignItems: 'center',
    backgroundColor: COLORS.basic800,
    padding: moderateScale(10),
    borderRadius: moderateScale(15),
  },
  currentIcon: {
    minWidth: scale(50),
    minHeight: verticalScale(50),
    borderRadius: moderateScale(15),
  },
  currentTemperature: {
    fontSize: moderateScale(18),
    color: COLORS.white,
    fontWeight: '700',
  },
  currentCondition: {
    fontSize: moderateScale(15),
    color: COLORS.primary100,
  },
  refreshFailed: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: HORIZONTAL_GAP,
    backgroundColor: COLORS.basic800,
  },
  refreshFailedText: {
    fontSize: moderateScale(15),
    color: COLORS.white,
  },
  details: {
    backgroundColor: COLORS.basic800,
    borderRadius: scale(10),
    padding: scale(10),
  },
  detail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: verticalScale(5),
  },
  detailTitle: {
    color: COLORS.primary100,
    fontSize: moderateScale(16),
    fontWeight: '300',
  },
  detailValue: {
    color: COLORS.primary100,
    fontSize: moderateScale(16),
    fontWeight: '400',
  },
  forecastList: {
    flex: 1,
    backgroundColor: COLORS.semiDarkBlue,
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: moderateScale(15),
    paddingVertical: moderateScale(8),
    backgroundColor: COLORS.semiDarkBlue,
  },
  forecastRowHighlighted: {
    backgroundColor: COLORS.darkViolet,
  },
  forecastDay: {
    flex: 1,
    fontSize: moderateScale(16),
    color: COLORS.white,
  },
  forecastIcon: {
    width: scale(44),
    height: scale(44),
  },
  forecastCondition: {
    flex: 1,
    fontSize: moderateScale(15),
    color: COLORS.purple,
    marginLeft: scale(6),
  },
  forecastMax: {
    minWidth: scale(52),
    textAlign: 'right',
    fontSize: moderateScale(16),
    fontWeight: '600',
    color: COLORS.white,
  },
  forecastMin: {
    minWidth: scale(52),
    textAlign: 'right',
    fontSize: moderateScale(16),
    color: COLORS.purple,
  },
});
