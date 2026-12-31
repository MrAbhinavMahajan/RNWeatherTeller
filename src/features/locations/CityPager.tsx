import { useEffect, useRef, type ReactNode } from 'react';
import { useWindowDimensions, View, type FlatList as FlatListType } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';

import type { GeoLocation } from '@core/domain/weather';

import { useLocations } from './store';

interface CityPagerProps {
  renderCity: (city: GeoLocation, visible: boolean) => ReactNode;
}

export function CityPager({ renderCity }: CityPagerProps) {
  const { width } = useWindowDimensions();
  const cities = useLocations((state) => state.cities);
  const activeId = useLocations((state) => state.activeId);
  const setActive = useLocations((state) => state.setActive);
  const list = useRef<FlatListType<GeoLocation>>(null);
  const activeIndex = Math.max(
    0,
    cities.findIndex((city) => city.id === activeId),
  );

  // Follows a selection, a reorder or a deletion that the city sheet makes.
  useEffect(() => {
    list.current?.scrollToIndex({ index: activeIndex, animated: false });
  }, [activeIndex]);

  return (
    <FlatList
      ref={list}
      data={cities}
      extraData={activeId}
      keyExtractor={(city) => city.id}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      windowSize={3}
      initialScrollIndex={activeIndex}
      getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      onMomentumScrollEnd={(event) => {
        const city = cities[Math.round(event.nativeEvent.contentOffset.x / width)];
        if (city) setActive(city.id);
      }}
      renderItem={({ item }) => (
        <View style={{ width }}>{renderCity(item, item.id === activeId)}</View>
      )}
    />
  );
}
