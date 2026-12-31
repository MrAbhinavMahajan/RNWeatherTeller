import { HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetProps } from './widgetEntries';

/**
 * The function becomes text that runs in the widget process. It can use its arguments, `@expo/ui`
 * components and modifiers, and nothing else from this file. Before the first forecast it gets no
 * props, so each one has a default.
 */
const widget = createWidget<WidgetProps>('WeatherWidget', (props, environment) => {
  'widget';
  const wide = environment.widgetFamily === 'systemMedium';
  const hours = props.hours ?? [];
  return (
    <VStack
      alignment="leading"
      spacing={2}
      modifiers={[
        foregroundStyle(props.ink ?? '#FFFFFF'),
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        containerBackground(
          {
            type: 'linearGradient',
            colors: [props.top ?? '#0B1220', props.bottom ?? '#25325B'],
            startPoint: { x: 0.5, y: 0 },
            endPoint: { x: 0.5, y: 1 },
          },
          'widget',
        ),
      ]}
    >
      <Text modifiers={[font({ size: 14, weight: 'semibold' }), lineLimit(1)]}>
        {props.city ?? 'Aether'}
      </Text>
      <HStack alignment="firstTextBaseline" spacing={8}>
        <Text modifiers={[font({ size: 40, weight: 'light' }), monospacedDigit(), lineLimit(1)]}>
          {props.temperature ?? '–'}
        </Text>
        {wide ? (
          <Text modifiers={[font({ size: 13 }), lineLimit(1)]}>{props.highLow ?? ''}</Text>
        ) : null}
      </HStack>
      <Spacer />
      <Text modifiers={[font({ size: 13 }), lineLimit(wide ? 1 : 3), minimumScaleFactor(0.8)]}>
        {props.summary ?? ''}
      </Text>
      {wide ? (
        <HStack spacing={0}>
          {hours.map((hour) => (
            <VStack key={hour.time} spacing={0} modifiers={[frame({ maxWidth: Infinity })]}>
              <Text modifiers={[font({ size: 11 }), lineLimit(1), minimumScaleFactor(0.6)]}>
                {hour.time}
              </Text>
              <Text modifiers={[font({ size: 14, weight: 'medium' }), monospacedDigit()]}>
                {hour.temperature}
              </Text>
            </VStack>
          ))}
        </HStack>
      ) : null}
    </VStack>
  );
});

export function publishWidget(entries: { date: Date; props: WidgetProps }[]): void {
  widget.updateTimeline(entries);
}
