import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { GeoLocation, WeatherSnapshot } from '@core/domain/weather';
import { buildSkyTimeline, sampleSky, type SkySample } from '@core/engines/skyTimeline';
import { TEXT_RGB, type Polarity, type Rgb } from '@core/theme/atmosphere';
import { useType } from '@core/i18n/typography';
import { spacing } from '@core/theme/tokens';

import { BentoGrid } from './bento/BentoGrid';
import { Hero } from './Hero';
import { TimeScrubber } from './TimeScrubber';
import { useWeather } from './useWeather';

const openCities = () => router.push('/cities');
const openSettings = () => router.push('/settings');

/** Parts from other features. The route supplies them, so this feature does not import those features. */
interface Slots {
  Sky: ComponentType<{ sky: SharedValue<SkySample> }>;
  /** Shown below the city name. */
  Banner?: ComponentType<{ polarity: Polarity; ink: string }>;
}

interface WeatherScreenProps extends Slots {
  location: GeoLocation;
}

export function WeatherScreen({ location, Sky, Banner }: WeatherScreenProps) {
  const type = useType();
  const { t } = useTranslation();
  const { data: snapshot, isError, refetch } = useWeather(location);
  const cityName = location.name || t('cities.myLocation');

  if (snapshot) {
    return <LiveWeather cityName={cityName} snapshot={snapshot} Sky={Sky} Banner={Banner} />;
  }
  return (
    <View style={styles.placeholder}>
      <StatusBar style="light" />
      <Text style={[type.body, styles.placeholderText]}>
        {isError ? t('status.unavailable') : t('status.loading')}
      </Text>
      {isError && (
        <Pressable accessibilityRole="button" onPress={() => refetch()} hitSlop={spacing.sm}>
          <Text style={[type.label, styles.placeholderText]}>{t('common.tryAgain')}</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={openCities} hitSlop={spacing.sm}>
        <Text style={[type.label, styles.placeholderText]}>{cityName} ▾</Text>
      </Pressable>
    </View>
  );
}

function toCss([r, g, b]: Rgb): string {
  'worklet';
  return `rgb(${r},${g},${b})`;
}

interface LiveWeatherProps extends Slots {
  cityName: string;
  snapshot: WeatherSnapshot;
}

function LiveWeather({ cityName, snapshot, Sky, Banner }: LiveWeatherProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const timeline = useMemo(() => buildSkyTimeline(snapshot), [snapshot]);
  const restPolarity = sampleSky(timeline, 0).polarity;
  const ink = toCss(TEXT_RGB[restPolarity]);

  const scrub = useSharedValue(0);
  const sky = useDerivedValue(() => sampleSky(timeline, scrub.get()));
  const textColor = useDerivedValue(() => toCss(TEXT_RGB[sky.get().polarity]));
  // The summary, the pill and the cards describe now, so they fade out during a scrub.
  const nowOnly = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, scrub.get() * 4) }));

  return (
    <View style={styles.root}>
      <StatusBar style={restPolarity === 'light' ? 'light' : 'dark'} />
      <Sky sky={sky} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={{ minHeight: height - insets.top - insets.bottom }}>
          <Hero
            cityName={cityName}
            onPressCity={openCities}
            onPressSettings={openSettings}
            snapshot={snapshot}
            sky={sky}
            scrub={scrub}
            textColor={textColor}
            restPolarity={restPolarity}
            nowOnly={nowOnly}
            banner={Banner && <Banner polarity={restPolarity} ink={ink} />}
          />
          <TimeScrubber
            timeline={timeline}
            timeZone={snapshot.timeZone}
            scrub={scrub}
            textColor={textColor}
          />
        </View>
        <Animated.View style={nowOnly}>
          <BentoGrid snapshot={snapshot} polarity={restPolarity} ink={ink} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#070B1E',
  },
  placeholderText: { color: '#FFFFFF' },
});
