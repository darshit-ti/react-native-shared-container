import { NativeModules } from 'react-native';

/**
 * `local`  -> per-app private storage (NSUserDefaults.standard / private SharedPreferences).
 * `shared` -> cross-app storage that every app signed by the same team can read/write
 *             (iOS App Group container / Android signature-protected ContentProvider).
 */
export type Scope = 'local' | 'shared';

/** Options for {@link configure}. */
export interface SharedSessionConfig {
  /**
   * Android only. The `applicationId`s of the sibling apps that participate in the
   * shared session. Every listed app must be signed with the same key and request the
   * `<applicationId>.permission.SHARED_SESSION` permission. The running app's own id is
   * always included automatically, so you only need to list the *other* apps.
   */
  peerAppIds?: string[];
  /**
   * iOS only. The App Group container id used for the `shared` scope. When omitted, the
   * value of `SharedAppGroupID` in the app's `Info.plist` is used.
   */
  appGroupId?: string;
}

type SharedSessionNativeModule = {
  appId: string;
  configure(peerAppIds: string[], appGroupId: string | null): Promise<boolean>;
  getItem(scope: Scope, key: string): Promise<string | null>;
  setItem(scope: Scope, key: string, value: string): Promise<boolean>;
  removeItem(scope: Scope, key: string): Promise<boolean>;
};

const LINKING_ERROR =
  "The native module 'SharedSession' is not linked. Make sure you ran `pod install` (iOS) " +
  'and rebuilt the app after adding react-native-shared-container.';

const SharedSession: SharedSessionNativeModule =
  (NativeModules.SharedSession as SharedSessionNativeModule) ??
  new Proxy(
    {} as SharedSessionNativeModule,
    {
      get() {
        throw new Error(LINKING_ERROR);
      },
    },
  );

/** The applicationId / bundle identifier of the running app (used to tell App A from App B). */
export const appId: string = NativeModules.SharedSession?.appId ?? '';

/**
 * Declare which sibling apps share the `shared` scope, and (on iOS) which App Group to use.
 * Call this once at app start-up before reading or writing the `shared` scope.
 *
 * ```ts
 * await configure({
 *   peerAppIds: ['com.example.appA', 'com.example.appB'],
 *   appGroupId: 'group.com.example.shared',
 * });
 * ```
 */
export function configure(config: SharedSessionConfig = {}): Promise<boolean> {
  return SharedSession.configure(config.peerAppIds ?? [], config.appGroupId ?? null);
}

export function getItem(scope: Scope, key: string): Promise<string | null> {
  return SharedSession.getItem(scope, key);
}

export function setItem(scope: Scope, key: string, value: string): Promise<boolean> {
  return SharedSession.setItem(scope, key, value);
}

export function removeItem(scope: Scope, key: string): Promise<boolean> {
  return SharedSession.removeItem(scope, key);
}

export default { appId, configure, getItem, setItem, removeItem };
