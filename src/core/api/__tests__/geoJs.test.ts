import { geoJsProvider } from '../adapters/geoJs';

const answer = (body: object, ok = true) =>
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue({ ok, status: ok ? 200 : 503, json: async () => body } as Response);

afterEach(() => jest.restoreAllMocks());

describe('geoJsProvider', () => {
  it('maps the answer, with coordinates as numbers', async () => {
    answer({
      city: 'Bengaluru',
      region: 'Karnataka',
      country: 'India',
      latitude: '12.9634',
      longitude: '77.5855',
      ip: '203.0.113.1',
    });
    await expect(geoJsProvider.locate()).resolves.toEqual({
      name: 'Bengaluru',
      detail: 'Karnataka, India',
      latitude: 12.9634,
      longitude: 77.5855,
    });
  });

  it('gives an empty name when only the country is known', async () => {
    answer({ country: 'India', latitude: '21.9', longitude: '77.9' });
    await expect(geoJsProvider.locate()).resolves.toMatchObject({ name: '', detail: 'India' });
  });

  it('fails on an address with no position, and on an HTTP error', async () => {
    answer({ latitude: 'nil', longitude: 'nil' });
    await expect(geoJsProvider.locate()).rejects.toThrow();
    answer({}, false);
    await expect(geoJsProvider.locate()).rejects.toThrow('HTTP 503');
  });
});
