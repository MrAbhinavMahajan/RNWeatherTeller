import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { GeoLocation, WeatherSnapshot } from '@/core/domain/weather';
import { buildSkyTimeline, sampleSky } from '@/core/engines/skyTimeline';
import { TEXT_RGB, type Rgb } from '@/core/theme/atmosphere';
import { spacing, type } from '@/core/theme/tokens';
import { SkyCanvas } from '@/features/atmosphere/SkyCanvas';

import { BentoGrid } from './bento/BentoGrid';
import { Hero } from './Hero';
import { TimeScrubber } from './TimeScrubber';
import { useWeather } from './useWeather';

const openCities = () => router.push('/cities');
const openSettings = () => router.push('/settings');

export function WeatherScreen({ location }: { location: GeoLocation }) {
  const { data: snapshot, isError, refetch } = useWeather(location);

  if (snapshot) {
    return <LiveWeather cityName={location.name} snapshot={snapshot} />;
  }
  return (
    <View style={styles.placeholder}>
      <StatusBar style="light" />
      <Text style={[type.body, styles.placeholderText]}>
        {isError ? 'Weather is not available.' : 'Loading weather…'}
      </Text>
      {isError && (
        <Pressable accessibilityRole="button" onPress={() => refetch()} hitSlop={spacing.sm}>
          <Text style={[type.label, styles.placeholderText]}>Try again</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={openCities} hitSlop={spacing.sm}>
        <Text style={[type.label, styles.placeholderText]}>{location.name} ▾</Text>
      </Pressable>
    </View>
  );
}

function toCss([r, g, b]: Rgb): string {
  'worklet';
  return `rgb(${r},${g},${b})`;
}

function LiveWeather({ cityName, snapshot }: { cityName: string; snapshot: WeatherSnapshot }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const timeline = useMemo(() => buildSkyTimeline(snapshot), [snapshot]);
  const restPolarity = sampleSky(timeline, 0).polarity;

  const scrub = useSharedValue(0);
  const sky = useDerivedValue(() => sampleSky(timeline, scrub.get()));
  const textColor = useDerivedValue(() => toCss(TEXT_RGB[sky.get().polarity]));
  // The summary, the pill and the cards describe now, so they fade out during a scrub.
  const nowOnly = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, scrub.get() * 4) }));

  return (
    <View style={styles.root}>
      <StatusBar style={restPolarity === 'light' ? 'light' : 'dark'} />
      <SkyCanvas sky={sky} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom + spacing.md }}>
        <View style={{ height: height - insets.top - insets.bottom }}>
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
          />
          <TimeScrubber
            timeline={timeline}
            utcOffsetSeconds={snapshot.utcOffsetSeconds}
            scrub={scrub}
            textColor={textColor}
          />
        </View>
        <Animated.View style={nowOnly}>
          <BentoGrid snapshot={snapshot} polarity={restPolarity} ink={toCss(TEXT_RGB[restPolarity])} />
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
