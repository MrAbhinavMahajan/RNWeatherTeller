import type { AqiStandard } from '@core/domain/settings';

/**
 * Offline map from ISO 3166 regions to the primary local language, units and AQI standard.
 * It names more languages than the app has dictionaries for. A language without one gives no suggestion.
 */
export type RegionLanguage =
  | 'ar'
  | 'bn'
  | 'ca'
  | 'cs'
  | 'da'
  | 'de'
  | 'el'
  | 'en'
  | 'es'
  | 'eu'
  | 'fi'
  | 'fr'
  | 'gl'
  | 'gu'
  | 'he'
  | 'hi'
  | 'hu'
  | 'id'
  | 'it'
  | 'ja'
  | 'kn'
  | 'ko'
  | 'ml'
  | 'mr'
  | 'nb'
  | 'nl'
  | 'pa'
  | 'pl'
  | 'pt'
  | 'ro'
  | 'ru'
  | 'sv'
  | 'ta'
  | 'te'
  | 'th'
  | 'tr'
  | 'uk'
  | 'vi'
  | 'zh';

export type UnitSystem = 'metric' | 'imperial';

const split = (codes: string) => codes.split(' ');

/** Countries with one dominant language. */
const COUNTRIES_BY_LANGUAGE: Partial<Record<RegionLanguage, string[]>> = {
  ar: split('AE BH DZ EG IQ JO KW LB LY MA OM QA SA SD SY TN YE'),
  bn: ['BD'],
  cs: ['CZ'],
  da: ['DK'],
  de: split('AT DE LI'),
  el: split('CY GR'),
  en: split('AU BS BZ CA GB GH GU IE JM KY LR NG NZ US'),
  es: split('AR BO CL CO CR CU DO EC ES GT HN MX NI PA PE PR PY SV UY VE'),
  fi: ['FI'],
  fr: split('BF BJ CI FR GA MC ML NE SN TG'),
  he: ['IL'],
  hu: ['HU'],
  id: ['ID'],
  it: split('IT SM VA'),
  ja: ['JP'],
  ko: split('KP KR'),
  nb: ['NO'],
  nl: split('NL SR'),
  pl: ['PL'],
  pt: split('AO BR MZ PT'),
  ro: split('MD RO'),
  ru: ['RU'],
  sv: ['SE'],
  th: ['TH'],
  tr: ['TR'],
  uk: ['UA'],
  vi: ['VN'],
  zh: split('CN TW'),
};

/**
 * Subdivisions that have their own language. India, Switzerland and Belgium have no country default:
 * a wrong guess there is worse than no suggestion.
 *
 * `[language, ...other spellings]`. The geocoder returns a code or a name, in the language of the device.
 */
const SUBDIVISIONS: Record<string, Record<string, readonly [RegionLanguage, ...string[]]>> = {
  IN: {
    KA: ['kn', 'Karnataka', 'ಕರ್ನಾಟಕ', 'कर्नाटक'],
    MH: ['mr', 'Maharashtra', 'महाराष्ट्र'],
    TN: ['ta', 'Tamil Nadu', 'தமிழ்நாடு', 'तमिलनाडु', 'तमिल नाडु'],
    KL: ['ml', 'Kerala', 'കേരളം', 'केरल'],
    AP: ['te', 'Andhra Pradesh', 'ఆంధ్ర ప్రదేశ్', 'ఆంధ్రప్రదేశ్', 'आंध्र प्रदेश', 'आन्ध्र प्रदेश'],
    TG: ['te', 'TS', 'Telangana', 'తెలంగాణ', 'तेलंगाना'],
    WB: ['bn', 'West Bengal', 'পশ্চিমবঙ্গ', 'पश्चिम बंगाल'],
    GJ: ['gu', 'Gujarat', 'ગુજરાત', 'गुजरात'],
    PB: ['pa', 'Punjab', 'ਪੰਜਾਬ', 'पंजाब'],
    DL: ['hi', 'Delhi', 'NCT', 'National Capital Territory of Delhi', 'दिल्ली'],
    UP: ['hi', 'Uttar Pradesh', 'उत्तर प्रदेश'],
    RJ: ['hi', 'Rajasthan', 'राजस्थान'],
    MP: ['hi', 'Madhya Pradesh', 'मध्य प्रदेश'],
    BR: ['hi', 'Bihar', 'बिहार'],
  },
  CH: {
    GE: ['fr', 'Geneva', 'Genève', 'Genf'],
    VD: ['fr', 'Vaud', 'Waadt'],
    NE: ['fr', 'Neuchâtel', 'Neuenburg'],
    JU: ['fr', 'Jura'],
    ZH: ['de', 'Zurich', 'Zürich'],
    BE: ['de', 'Bern', 'Berne'],
    BS: ['de', 'Basel-Stadt', 'Basel-City'],
    LU: ['de', 'Lucerne', 'Luzern'],
    SG: ['de', 'St. Gallen', 'Saint Gallen'],
    TI: ['it', 'Ticino', 'Tessin'],
  },
  BE: {
    VLG: ['nl', 'Flanders', 'Vlaanderen', 'Vlaams Gewest', 'Flemish Region', 'Flandern'],
    WAL: ['fr', 'Wallonia', 'Wallonie', 'Région Wallonne', 'Walloon Region', 'Wallonien'],
  },
  ES: {
    CT: ['ca', 'Catalonia', 'Catalunya', 'Cataluña', 'Katalonien'],
    // ISO 3166-2 has PV for the Basque Country. EU is an informal code.
    PV: ['eu', 'EU', 'Basque Country', 'Euskadi', 'País Vasco', 'Baskenland'],
    GA: ['gl', 'Galicia', 'Galiza', 'Galicien'],
  },
  CA: { QC: ['fr', 'Quebec', 'Québec'] },
};

const COUNTRY_LANGUAGE = new Map(
  (Object.entries(COUNTRIES_BY_LANGUAGE) as [RegionLanguage, string[]][]).flatMap(
    ([language, countries]) => countries.map((country) => [country, language] as const),
  ),
);

/** Places that forecast in °F and mph. */
const IMPERIAL = new Set(split('AS BS BZ FM GU KY LR MH MP PR PW US VI'));

/** EU member states plus Iceland, Liechtenstein, Norway and Switzerland. */
const EUROPEAN_AQI = new Set(
  split(
    'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH',
  ),
);

/** Ignores case and Latin accents. Indic vowel signs stay, because they change the word. */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .trim()
    .toLowerCase();
}

/**
 * The ISO 3166-2 code for a geocoder result, for example `IN` + `Karnataka` → `IN-KA`.
 * Returns the country code alone when the subdivision is not known.
 */
export function toRegionCode(countryCode: string, subdivision: string | null): string {
  if (!subdivision) return countryCode;
  const wanted = fold(subdivision);
  const match = Object.entries(SUBDIVISIONS[countryCode] ?? {}).find(([code, [, ...names]]) =>
    [code, ...names].some((name) => fold(name) === wanted),
  );
  if (match) return `${countryCode}-${match[0]}`;
  return /^[A-Z0-9]{1,3}$/.test(subdivision) ? `${countryCode}-${subdivision}` : countryCode;
}

/** The primary local language of an ISO 3166-1 or 3166-2 code. Null when there is no clear one. */
export function languageOfRegion(regionCode: string): RegionLanguage | null {
  const [country = '', subdivision = ''] = regionCode.split('-');
  return SUBDIVISIONS[country]?.[subdivision]?.[0] ?? COUNTRY_LANGUAGE.get(country) ?? null;
}

export function unitSystemOf(countryCode: string | null): UnitSystem {
  return countryCode !== null && IMPERIAL.has(countryCode) ? 'imperial' : 'metric';
}

export function aqiStandardOf(countryCode: string | null): AqiStandard {
  if (countryCode === 'IN') return 'in_naqi';
  return countryCode !== null && EUROPEAN_AQI.has(countryCode) ? 'eu_eaqi' : 'us_epa';
}
