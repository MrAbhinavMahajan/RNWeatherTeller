const expoConfig = require('eslint-config-expo/flat');
const boundaries = require('eslint-plugin-boundaries');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  { ignores: ['node_modules/', 'dist/', 'ios/', 'android/', '.expo/', 'expo-env.d.ts'] },
  // Also registers the `@typescript-eslint` and `react-hooks` plugins that the rules below use.
  expoConfig,
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // `@ts-expect-error` needs a description. `@ts-ignore` and `@ts-nocheck` are never allowed.
      '@typescript-eslint/ban-ts-comment': 'error',
      // Allows `typeof import('./x.json')`, which types a lazy `require`.
      '@typescript-eslint/consistent-type-imports': ['error', { disallowTypeAnnotations: false }],
      'no-console': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  { files: ['src/core/telemetry/logger.ts'], rules: { 'no-console': 'off' } },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**', '**/__fixtures__/**', 'src/core/i18n/locales/**'],
    rules: { 'max-lines': ['warn', { max: 200 }] },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'core', pattern: 'src/core' },
        { type: 'shared', pattern: 'src/shared' },
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
      ],
    },
    rules: {
      // A new folder in `src` must get a layer here before it can hold code.
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: { to: { element: { types: ['app', 'feature', 'shared', 'core'] } } },
            },
            { from: { element: { type: 'core' } }, allow: { to: { element: { type: 'core' } } } },
            {
              from: { element: { type: 'shared' } },
              allow: { to: { element: { types: ['shared', 'core'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: { to: { element: { types: ['shared', 'core'] } } },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: {
                  element: {
                    type: 'feature',
                    captured: { feature: '{{ from.element.captured.feature }}' },
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
]);
