/** 8pt grid. */
export const spacing = { xs: 8, sm: 16, md: 24, lg: 32, xl: 48, xxl: 64 } as const;

export const radius = { pill: 999, card: 24 } as const;

/** Latin metrics. Screens read `useType()`, which adapts them to the script. */
export const typeScale = {
  hero: { fontSize: 96, lineHeight: 104, fontWeight: '200' },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  body: { fontSize: 20, lineHeight: 28, fontWeight: '400' },
  label: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '600', textTransform: 'uppercase' },
} as const;

/** Colours of the slide-up sheets. The contrast ratio is 18:1. */
export const sheet = {
  ink: '#FFFFFF',
  surface: '#0B1220',
  /** Opaque panel above `surface`, for a sheet over a sheet. */
  raised: '#1A2233',
  field: 'rgba(255,255,255,0.12)',
} as const;

export const tabularNums = { fontVariant: ['tabular-nums'] } as const;
