// In-memory stand-in for the react-native-shared-container native module, used by Jest.
// `shared` mimics the cross-app container; `local` mimics this app's private store.
type Scope = 'local' | 'shared';

interface SharedSessionConfig {
  peerAppIds?: string[];
  appGroupId?: string;
}

const stores: { local: Record<string, string>; shared: Record<string, string> } = {
  local: {},
  shared: {},
};

export const appId = 'com.technoidentity.shared.container';

export function configure(_config: SharedSessionConfig = {}): Promise<boolean> {
  return Promise.resolve(true);
}

export function getItem(scope: Scope, key: string): Promise<string | null> {
  return Promise.resolve(stores[scope][key] ?? null);
}

export function setItem(scope: Scope, key: string, value: string): Promise<boolean> {
  stores[scope][key] = value;
  return Promise.resolve(true);
}

export function removeItem(scope: Scope, key: string): Promise<boolean> {
  delete stores[scope][key];
  return Promise.resolve(true);
}

// Test helpers (not part of the real module API).
export function __reset(): void {
  stores.local = {};
  stores.shared = {};
}

/** Simulate the sibling app having written the shared account while this app's local store is empty. */
export function __setSharedRaw(key: string, value: string): void {
  stores.shared[key] = value;
}

export default { appId, configure, getItem, setItem, removeItem };
