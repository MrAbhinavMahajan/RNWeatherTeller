/** The one place that writes to the console. A crash reporter connects here when the app has one. */
export const logger = {
  /** A failure that the app recovers from. */
  warn(message: string, error?: unknown): void {
    if (__DEV__) console.warn(message, error);
  },
};
