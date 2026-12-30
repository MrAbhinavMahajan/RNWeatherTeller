import { HOUR, hourAt, NOON, snapshotWith } from '@/core/engines/__fixtures__/weather';
import type { ClockFormat } from '@/core/engines/formatters';
import { buildHumanSummary } from '@/core/engines/humanSummary';
import { compareToYesterday } from '@/core/engines/vsYesterday';

import { initI18n, resources } from '../index';
import { deltaText, nowcastText, summaryText } from '../weatherText';

const i18n = initI18n('en');
const en = i18n.getFixedT('en');
const hi = i18n.getFixedT('hi');
const ar = i18n.getFixedT('ar');
const zurich: ClockFormat = { timeZone: 'Europe/Zurich', language: 'en', hour12: false };

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flatten(node: object, prefix = ''): Record<string, string> {
  return Object.entries(node).reduce<Record<string, string>>((all, [key, value]) => {
    const path = `${prefix}${key}`;
    return typeof value === 'string' ? { ...all, [path]: value } : { ...all, ...flatten(value, `${path}.`) };
  }, {});
}
const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map((match) => match[1]).sort();

describe('dictionaries', () => {
  const reference = flatten(resources.en.translation);

  it.each(['hi', 'ar'] as const)('%s has each English key, with the same parameters', (language) => {
    const dictionary = flatten(resources[language].translation);
    for (const [key, text] of Object.entries(reference)) {
      expect(dictionary).toHaveProperty([key]);
      // A plural form such as "one minute" can leave the count out.
      if (!PLURAL_SUFFIX.test(key)) {
        expect([key, placeholders(dictionary[key])]).toEqual([key, placeholders(text)]);
      }
    }
  });

  it('gives Arabic all six plural forms for each counted key', () => {
    const arabic = Object.keys(flatten(resources.ar.translation));
    const counted = new Set(arabic.filter((key) => PLURAL_SUFFIX.test(key)).map((key) => key.replace(PLURAL_SUFFIX, '')));
    for (const stem of counted) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        expect(arabic).toContain(`${stem}_${form}`);
      }
    }
  });
});

describe('pluralization', () => {
  it('selects the English form by count', () => {
    expect(nowcastText(en, { key: 'rain.startsIn', count: 1, active: true })).toBe('Rain starts in 1 minute.');
    expect(nowcastText(en, { key: 'rain.startsIn', count: 30, active: true })).toBe('Rain starts in 30 minutes.');
    expect(nowcastText(en, { key: 'rain.none', active: false })).toBe('No rain in the next hour.');
  });

  it('selects the Arabic dual, few and many forms', () => {
    const text = (count: number) => nowcastText(ar, { key: 'rain.stopsIn', count, active: true });
    expect(text(2)).toBe('يتوقف المطر بعد دقيقتين.');
    expect(text(3)).toBe('يتوقف المطر بعد 3 دقائق.');
    expect(text(15)).toBe('يتوقف المطر بعد 15 دقيقة.');
  });
});

describe('summaryText', () => {
  const rainSoon = buildHumanSummary(
    snapshotWith({ temperatureC: 27, apparentC: 27 }, [hourAt(2, { precipProbabilityPct: 70 })]),
  );

  it('builds the English sentence from a key and parameters', () => {
    expect(summaryText(en, rainSoon, zurich)).toBe('Warm & clear. Rain likely around 16:00—grab a light shell.');
    expect(summaryText(en, buildHumanSummary(snapshotWith()), zurich)).toBe('Mild & clear.');
  });

  it('builds the same summary in Hindi and Arabic, with the city time', () => {
    expect(summaryText(hi, rainSoon, { ...zurich, language: 'hi' })).toBe(
      'मौसम गर्म और साफ़ है। 16:00 के आसपास बारिश की संभावना है—हल्की जैकेट साथ रखें।',
    );
    expect(summaryText(ar, rainSoon, { ...zurich, language: 'ar' })).toBe(
      'الطقس دافئ وصافٍ. يُحتمل هطول المطر نحو الساعة 16:00، فخذ سترة خفيفة.',
    );
  });

  it('formats the time in the zone of the city', () => {
    const storm = buildHumanSummary(snapshotWith({}, [hourAt(1, { condition: 'thunderstorm' })]));
    expect(storm).toMatchObject({ time: NOON + HOUR });
    expect(summaryText(en, storm, { ...zurich, timeZone: 'Asia/Kolkata' })).toBe(
      'Thunderstorm around 18:30. Plan to be indoors.',
    );
  });
});

describe('deltaText', () => {
  const delta = compareToYesterday(
    snapshotWith({ temperatureC: 20, humidityPct: 40 }, [hourAt(-24, { temperatureC: 23, humidityPct: 65 })]),
    'c',
  );

  it('joins temperature and humidity with a template, not by concatenation', () => {
    expect(delta && deltaText(en, delta)).toBe('3° cooler, much less humid');
    expect(delta && deltaText(ar, delta)).toBe('أبرد بـ 3 درجات، أقل رطوبة بكثير');
  });

  it('shows temperature only when humidity did not change', () => {
    expect(deltaText(hi, { temperature: { key: 'delta.same' }, humidity: null })).toBe('कल जैसा ही');
  });
});
