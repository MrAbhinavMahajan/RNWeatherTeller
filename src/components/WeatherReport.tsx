import React from 'react';
import {FlatList, Image, StyleSheet, Text, View} from 'react-native';
import {moderateScale, scale, verticalScale} from 'react-native-size-matters';
import {COLORS, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';
import {
  formatDeviceDate,
  formatDeviceTime,
  formatTimeAtUtcOffset,
  useCurrentMinute,
  weekdayAtUtcOffset,
} from '../time';
import type {Reading, Weather} from '../weatherApi';

const iconSource = (icon: string) => ({
  uri: `https://openweathermap.org/img/wn/${icon}@4x.png`,
});

const Clock = () => {
  const now = useCurrentMinute();
  return (
    <View style={styles.clock}>
      <Text style={styles.time}>{formatDeviceTime(now)}</Text>
      <Text style={styles.date}>{formatDeviceDate(now)}</Text>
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
  const {current, sunriseUnixSeconds, sunsetUnixSeconds, utcOffsetSeconds} =
    weather;

  return (
    <View style={styles.currentConditions}>
      <View style={styles.row}>
        <Clock />
        <View style={styles.currentCard}>
          <Image
            source={iconSource(current.icon)}
            style={styles.currentIcon}
            resizeMode="contain"
          />
          <Text style={styles.currentTemperature}>
            {Math.round(current.celsius)}°C
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <Detail title="Humidity" value={`${current.humidityPercent}%`} />
        <Detail title="Pressure" value={`${current.pressureHpa} hPa`} />
        <Detail
          title="Sunrise"
          value={formatTimeAtUtcOffset(sunriseUnixSeconds, utcOffsetSeconds)}
        />
        <Detail
          title="Sunset"
          value={formatTimeAtUtcOffset(sunsetUnixSeconds, utcOffsetSeconds)}
        />
      </View>
    </View>
  );
};

const ForecastValue = ({title, value}: {title: string; value: string}) => (
  <View style={styles.forecastValue}>
    <Text style={styles.forecastTitle}>{title}</Text>
    <Text style={styles.forecastText}>{value}</Text>
  </View>
);

type ForecastRowProps = {
  reading: Reading;
  weekday: string;
  highlighted: boolean;
};

const ForecastRow = ({reading, weekday, highlighted}: ForecastRowProps) => (
  <View
    style={[styles.forecastRow, highlighted && styles.forecastRowHighlighted]}>
    <View style={styles.forecastCondition}>
      <Text style={styles.forecastTitle}>{weekday}</Text>
      <Image
        source={iconSource(reading.icon)}
        style={styles.forecastIcon}
        resizeMode="contain"
      />
      <Text style={styles.condition}>{reading.condition}</Text>
    </View>
    <ForecastValue title="Pressure" value={`${reading.pressureHpa} hPa`} />
    <ForecastValue title="Humidity" value={`${reading.humidityPercent}%`} />
  </View>
);

export const WeatherReport = ({weather}: {weather: Weather}) => (
  <View style={styles.container}>
    <CurrentConditions weather={weather} />
    <FlatList
      style={styles.forecastList}
      data={weather.daily}
      keyExtractor={reading => String(reading.unixSeconds)}
      renderItem={({item, index}) => (
        <ForecastRow
          reading={item}
          weekday={weekdayAtUtcOffset(
            item.unixSeconds,
            weather.utcOffsetSeconds,
          )}
          highlighted={index % 2 === 0}
        />
      )}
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
    fontWeight: '100',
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
    padding: moderateScale(15),
    alignItems: 'center',
    backgroundColor: COLORS.semiDarkBlue,
  },
  forecastRowHighlighted: {
    backgroundColor: COLORS.darkViolet,
  },
  forecastCondition: {
    alignItems: 'center',
  },
  forecastIcon: {
    width: scale(100),
    height: verticalScale(50),
  },
  condition: {
    fontSize: moderateScale(15),
    fontWeight: '600',
    color: COLORS.white,
  },
  forecastValue: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forecastTitle: {
    fontSize: moderateScale(16),
    color: COLORS.purple,
    marginBottom: 7,
  },
  forecastText: {
    fontSize: moderateScale(16),
    color: COLORS.white,
    marginBottom: 7,
  },
});
