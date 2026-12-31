export type PermissionId =
  'locationForeground' | 'locationBackground' | 'notifications' | 'exactAlarm';

export type PermissionState =
  | 'undetermined'
  | 'granted'
  /** Granted with less than the full scope, for example approximate location. */
  | 'limited'
  | 'denied_can_ask'
  /** Only the system settings can change it. */
  | 'blocked'
  /** The device or this build does not support it. */
  | 'unavailable';

/** `tap` = the user started it. `app` = the app started it, so it must be polite. */
export type PermissionTrigger = 'tap' | 'app';

export interface PermissionAdapter {
  /** This permission is asked for first. */
  prerequisite?: PermissionId;
  /** Explain before the system dialog, also after a tap. The stores require it for some permissions. */
  alwaysExplain?: boolean;
  check: () => Promise<PermissionState>;
  request: () => Promise<PermissionState>;
}

export type PermissionRegistry = Record<PermissionId, PermissionAdapter>;

export interface Declines {
  count: number;
  /** Epoch ms of the last one. */
  lastAt: number;
}
