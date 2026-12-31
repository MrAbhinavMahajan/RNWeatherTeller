import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, {
  clamp,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { weatherQuery } from '@core/api/weatherQuery';
import type { GeoLocation, WeatherSnapshot } from '@core/domain/weather';
import {
  buildSkyTimeline,
  sampleScene,
  sampleSky,
  type SkySample,
} from '@core/engines/skyTimeline';
import { catchUp } from '@core/engines/forecastAt';
import type { SkyScene } from '@core/theme/atmosphere';
import { mixRgb, SCRIM_RGB, TEXT_RGB, toCss, type Polarity, type Rgb } from '@core/theme/contrast';
import { useResponsiveLayout } from '@core/theme/responsive';
import { spacing } from '@core/theme/tokens';
import { useFormattedWeather } from '@core/settings/useFormattedWeather';

import { BentoGrid } from './bento/BentoGrid';
import { COLLAPSED_HEIGHT, CollapsedHeader } from './CollapsedHeader';
import { Hero } from './Hero';
import { TimeScrubber } from './TimeScrubber';
import { openCities, WeatherStatus } from './WeatherStatus';

/** The Gesture Handler version, so that the scrubber can win over the scroll. */
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

const BODY_FADE_DISTANCE = spacing.xl;

const openSettings = () => router.push('/settings');

/** Parts from other features. The route supplies them, so this feature does not import those features. */
interface Slots {
  Sky: ComponentType<{ sample: SharedValue<SkySample>; visible: boolean }>;
  /** Shown below the city name. */
  Banner?: ComponentType<{ polarity: Polarity; accent: Rgb; ink: string }>;
  /** False for a city page that is not on the screen. */
  visible: boolean;
  /** Shows this sky in place of the real one. For the weather simulator. */
  scene?: SkyScene | null;
  onLongPressCity?: () => void;
}

interface WeatherScreenProps extends Slots {
  location: GeoLocation;
}

export function WeatherScreen({ location, ...slots }: WeatherScreenProps) {
  const { t } = useTranslation();
  const { data, isError, refetch, dataUpdatedAt, errorUpdatedAt } = useQuery(
    weatherQuery(location),
  );
  const [openedAt] = useState(() => Date.now());
  // Offline, the cached forecast still knows the present hour. Each failed refresh moves it on.
  const now = Math.max(openedAt, dataUpdatedAt, errorUpdatedAt);
  const snapshot = useMemo(() => data && catchUp(data, now), [data, now]);
  const cityName = location.name || t('cities.myLocation');

  if (data && snapshot) {
    return (
      <LiveWeather
        cityName={cityName}
        snapshot={snapshot}
        updatedAt={data.current.time}
        offline={isError}
        {...slots}
      />
    );
  }
  return <WeatherStatus cityName={cityName} onRetry={isError ? refetch : undefined} />;
}

interface LiveWeatherProps extends Slots {
  cityName: string;
  snapshot: WeatherSnapshot;
  /** Time of the last forecast from the network. */
  updatedAt: number;
  /** The last refresh failed. */
  offline: boolean;
}

function LiveWeather({
  cityName,
  snapshot,
  updatedAt,
  offline,
  Sky,
  Banner,
  visible,
  scene = null,
  onLongPressCity,
}: LiveWeatherProps) {
  const layout = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const format = useFormattedWeather();
  const timeline = useMemo(() => buildSkyTimeline(snapshot), [snapshot]);
  const rest = scene ? sampleScene(scene, snapshot.current) : sampleSky(timeline, 0);
  const restPolarity = rest.polarity;
  const accent = rest.stops[4];
  const ink = toCss(TEXT_RGB[restPolarity]);

  const scrub = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const sky = useDerivedValue(() => {
    const real = sampleSky(timeline, scrub.get());
    const sample = scene ? sampleScene(scene, real) : real;
    // White text that scrolls over a bright moon has no contrast, so the moon and sun fade first.
    const bodyFade = clamp(1 - scrollY.get() / BODY_FADE_DISTANCE, 0, 1);
    return { ...sample, bodyOpacity: sample.bodyOpacity * bodyFade };
  });
  const textColor = useDerivedValue(() => toCss(TEXT_RGB[sky.get().polarity]));
  const inkStyle = useAnimatedStyle(() => ({ color: textColor.get() }));

  // The bar replaces the temperature while the temperature moves out below it.
  const collapseFrom = layout.headerHeight + spacing.sm - COLLAPSED_HEIGHT;
  const collapse = useDerivedValue(() =>
    clamp((scrollY.get() - collapseFrom) / layout.hero.lineHeight, 0, 1),
  );
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));

  // The summary, the pill and the cards describe now, so they fade out during a scrub.
  const nowOnly = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, scrub.get() * 4) }));

  return (
    <View style={styles.root}>
      <StatusBar style={restPolarity === 'light' ? 'light' : 'dark'} />
      <Sky sample={sky} visible={visible} />
      <AnimatedScrollView
        onScroll={onScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: layout.contentWidth,
          alignSelf: 'center',
          paddingTop: insets.top,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={{ minHeight: layout.stageHeight }}>
          <Hero
            cityName={cityName}
            onPressCity={openCities}
            onLongPressCity={onLongPressCity}
            onPressSettings={openSettings}
            snapshot={snapshot}
            updatedAt={updatedAt}
            offline={offline}
            sky={sky}
            scrub={scrub}
            textColor={textColor}
            restPolarity={restPolarity}
            accent={accent}
            nowOnly={nowOnly}
            collapse={collapse}
            banner={Banner && <Banner polarity={restPolarity} accent={accent} ink={ink} />}
          />
          <TimeScrubber
            timeline={timeline}
            timeZone={snapshot.timeZone}
            scrub={scrub}
            textColor={textColor}
          />
        </View>
        <Animated.View style={nowOnly}>
          <BentoGrid snapshot={snapshot} polarity={restPolarity} accent={accent} ink={ink} />
        </Animated.View>
      </AnimatedScrollView>
      <CollapsedHeader
        cityName={cityName}
        temperature={`${format.temperature(snapshot.current.temperatureC)}°`}
        collapse={collapse}
        background={toCss(mixRgb(rest.stops[0], SCRIM_RGB[restPolarity], rest.scrimAlpha))}
        color={inkStyle}
        width={layout.contentWidth}
        onPressCity={openCities}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
