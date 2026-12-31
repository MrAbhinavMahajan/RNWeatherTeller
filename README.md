# Aether

A weather app that tells you what to do, then shows you why.

> Warm & clear. Rain likely around 4 PM—grab a light shell.  
> vs. yesterday: 3° cooler, much less humid

Drag the timeline and the next 24 hours play out: the sky changes color, the sun sets, the moon rises, and the temperature follows your thumb.

## Run

```bash
npm install
npm run ios        # or: npm run android
```

This compiles a development build. Expo Go does not work, because Skia and MMKV are native modules. No API key is needed.

```bash
npm run verify     # typecheck, lint, tests
```

## How it works

**The scrubber never touches React.** One shared value holds the scrub position. Worklets read it to blend the sky, move the sun, and format the clock.

**Text stays readable on every sky.** Each frame picks light or dark text and the thinnest scrim that reaches a 4.5:1 contrast ratio. Tests check it across the full 24 hours.

**Engines return keys, not sentences.** `humanSummary` returns `summary.rainSoon` and a timestamp. The UI turns that into English, Hindi, or Arabic, in the city's own time zone.

**Data stays metric.** Units convert at render, so switching °C to °F makes no network request.

**Cards rank themselves.** Rain in the next hour goes first, then bad air, high UV, golden hour, and strong wind. A lifestyle lens shifts the order for runners, commuters, and photographers.

## Structure

```text
src/
├── app/           routes
├── core/
│   ├── domain/    types, no dependencies
│   ├── engines/   pure logic: summary, sun, contrast timeline, AQI, units
│   ├── api/       ports, Zod schemas, Open-Meteo adapters
│   ├── i18n/      en, hi, ar, with compile-time key checks
│   ├── storage/   MMKV
│   └── theme/     palettes, contrast, tokens
├── features/      atmosphere, weather, locations, settings
└── shared/        glass card, segmented control, option sheet
```

The UI never sees a provider's response. To change the weather source, implement `WeatherProvider` and select it in `core/api/provider.ts`.

## Good to know

- The India AQI is an estimate from current PM2.5 and PM10. The official index uses 24-hour means and more pollutants.
- Switching to or from Arabic needs a reload, because the layout direction is set at launch.

## Built with

Expo 58 · React Native 0.88 · Skia · Reanimated 4 · TanStack Query · Zustand · MMKV · Zod · i18next

Weather, air quality, and city search by [Open-Meteo](https://open-meteo.com).
