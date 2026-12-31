/**
 * Babel turns each `'widget'` function into text, which runs alone in the widget process. These tests
 * run that text with only the globals of that process, so a forbidden import or constant fails here.
 */
const mockLayouts: Record<string, string> = {};
jest.mock('expo-widgets', () => {
  const capture = (name: string, layout: string) => {
    mockLayouts[name] = layout;
    return {};
  };
  return { createWidget: capture, createLiveActivity: capture };
});
/** A component is its name. A modifier returns its name and arguments. */
const mockNames = () =>
  new Proxy(
    { __esModule: true },
    { get: (target, name) => (name === '__esModule' ? target.__esModule : String(name)) },
  );
jest.mock('@expo/ui/swift-ui', () => mockNames());
jest.mock('@expo/ui/swift-ui/modifiers', () => mockNames());
jest.mock('@expo/ui/jetpack-compose', () => mockNames());
jest.mock('@expo/ui/jetpack-compose/modifiers', () => mockNames());

const jsx = (type: string, props: object) => ({ type, props });
const names = (list: string[], make: (name: string) => unknown) =>
  Object.fromEntries(list.map((name) => [name, make(name)]));
const modifier = (name: string) => (value: unknown) => ({ [name]: value });
const SWIFT = {
  ...names(['VStack', 'HStack', 'Text', 'Spacer', 'Image'], String),
  ...names(
    'containerBackground font foregroundStyle frame lineLimit minimumScaleFactor monospacedDigit opacity padding'.split(
      ' ',
    ),
    modifier,
  ),
};
const COMPOSE = {
  ...names(['Column', 'Text'], String),
  ...names(['background', 'fillMaxSize', 'openURL', 'paddingAll'], modifier),
};

function render(name: string, globals: object, props: object, environment: object = {}): string {
  const scope = { ...globals, _jsx: jsx, _jsxs: jsx, _jsxDEV: jsx, _jsxFileName: '' };
  const run = new Function(...Object.keys(scope), `"use strict"; return (${mockLayouts[name]});`)(
    ...Object.values(scope),
  ) as (props: object, environment: object) => object;
  return JSON.stringify(run(props, environment));
}

const props = {
  city: 'Zürich',
  temperature: '20°',
  highLow: 'H 24° · L 12°',
  summary: 'Mild & clear.',
  hours: [{ time: '15:00', temperature: '21°' }],
  top: '#112233',
  bottom: '#445566',
  ink: '#FFFFFF',
};

describe('iOS widget', () => {
  beforeAll(() => void jest.requireActual('../weatherWidget.ios'));

  it('shows the hours in the medium size only', () => {
    const small = render('WeatherWidget', SWIFT, props, { widgetFamily: 'systemSmall' });
    const medium = render('WeatherWidget', SWIFT, props, { widgetFamily: 'systemMedium' });
    expect(small).toContain('Mild & clear.');
    expect(small).toContain('containerBackground');
    expect(small).not.toContain('15:00');
    expect(medium).toContain('15:00');
  });

  it('renders before the first forecast', () => {
    expect(render('WeatherWidget', SWIFT, {}, { widgetFamily: 'systemMedium' })).toContain(
      'Aether',
    );
  });
});

describe('Android widget', () => {
  it('renders with and without a forecast', () => {
    jest.isolateModules(() => void jest.requireActual('../weatherWidget.tsx'));
    expect(render('WeatherWidget', COMPOSE, props)).toContain('Mild & clear.');
    expect(render('WeatherWidget', COMPOSE, {})).toContain('Aether');
  });
});

describe('rain activity', () => {
  it('fills the banner and the Dynamic Island', () => {
    jest.requireActual('../rainActivity.ios');
    const status = { city: 'Zürich', text: 'Rain from 14:30', time: '14:30' };
    const layout = JSON.parse(render('RainActivity', SWIFT, status, { isStale: true }));
    expect(Object.keys(layout)).toEqual(
      expect.arrayContaining(['banner', 'compactLeading', 'compactTrailing', 'minimal']),
    );
    expect(JSON.stringify(layout.banner)).toContain('Rain from 14:30');
    expect(JSON.stringify(layout.compactTrailing)).toContain('14:30');
  });
});
