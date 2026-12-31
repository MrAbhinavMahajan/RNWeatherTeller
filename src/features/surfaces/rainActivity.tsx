import type { RainStatus } from './rainStatus';

/** Live Activities exist on iOS only. The name ends in `.tsx` because Metro finds `.ts` before `.ios.tsx`. */
export async function publishRain(_status: RainStatus | null, _staleAt: Date): Promise<void> {}
