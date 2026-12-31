import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, openURL, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetProps } from './widgetEntries';

/** Android. See `weatherWidget.ios.tsx` for what a widget function can use. */
const widget = createWidget<WidgetProps>('WeatherWidget', (props) => {
  'widget';
  const ink = props.ink ?? '#FFFFFF';
  return (
    <Column
      modifiers={[
        fillMaxSize(),
        background(props.top ?? '#0B1220'),
        openURL('aether://'),
        paddingAll(16),
      ]}
    >
      <Text color={ink} maxLines={1} style={{ fontSize: 14, fontWeight: '600' }}>
        {props.city ?? 'Aether'}
      </Text>
      <Text color={ink} maxLines={1} style={{ fontSize: 36, fontWeight: '300' }}>
        {props.temperature ?? '–'}
      </Text>
      <Text color={ink} maxLines={1} style={{ fontSize: 13 }}>
        {props.highLow ?? ''}
      </Text>
      <Text color={ink} maxLines={2} style={{ fontSize: 13 }}>
        {props.summary ?? ''}
      </Text>
    </Column>
  );
});

/** Android has no timeline, so the background refresh supplies each new state. */
export function publishWidget(entries: { date: Date; props: WidgetProps }[]): void {
  const now = Date.now();
  const entry = entries.findLast(({ date }) => date.getTime() <= now) ?? entries[0];
  if (entry) widget.updateSnapshot(entry.props);
}
