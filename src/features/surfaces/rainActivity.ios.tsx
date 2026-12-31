import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  font,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  opacity,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity } from 'expo-widgets';
import { AppState } from 'react-native';

import type { RainStatus } from './rainStatus';

const activity = createLiveActivity<RainStatus>('RainActivity', (props, environment) => {
  'widget';
  const icon = <Image systemName="cloud.rain.fill" size={18} />;
  const text = (
    <Text
      modifiers={[font({ size: 16, weight: 'semibold' }), lineLimit(2), minimumScaleFactor(0.8)]}
    >
      {props.text}
    </Text>
  );
  return {
    banner: (
      <HStack
        spacing={12}
        modifiers={[padding({ all: 16 }), opacity(environment.isStale ? 0.5 : 1)]}
      >
        {icon}
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 13 }), lineLimit(1)]}>{props.city}</Text>
          {text}
        </VStack>
        <Spacer />
      </HStack>
    ),
    compactLeading: icon,
    compactTrailing: <Text modifiers={[font({ size: 13 }), monospacedDigit()]}>{props.time}</Text>,
    minimal: icon,
    expandedLeading: icon,
    expandedCenter: text,
  };
});

/** Starts, updates or ends the one rain activity. iOS lets an app start it only in the foreground. */
export async function publishRain(status: RainStatus | null, staleAt: Date): Promise<void> {
  const running = activity.getInstances();
  if (!status) {
    await Promise.all(running.map((instance) => instance.end('immediate')));
  } else if (running[0]) {
    await running[0].update(status, staleAt);
  } else if (AppState.currentState === 'active') {
    activity.start(status, 'aether://', staleAt);
  }
}
