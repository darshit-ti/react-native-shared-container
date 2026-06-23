import { getItem, setItem, removeItem } from 'react-native-shared-container';

/**
 * Session model
 * -------------
 * There are two layers of state:
 *
 *  1. `account` (SHARED, cross-app)  — the identity of the signed-in user. Lives in the
 *     iOS App Group / Android shared ContentProvider, so every sibling app sees it.
 *
 *  2. `localState` (LOCAL, per-app)  — how THIS particular app last left the session:
 *       - undefined  : this app has never been opened / decided anything yet
 *       - 'active'   : the user is actively signed in on this app
 *       - 'logged_out: the user explicitly logged out *on this app* (but the shared
 *                      account may still be alive because another app keeps it)
 *
 * This mirrors the Facebook / Instagram behaviour:
 *  - Sign in on App A  -> account written to shared storage.
 *  - Open App B (fresh) -> shared account present, no local logout -> go straight Home.
 *  - Log out on App A   -> only App A's localState becomes 'logged_out'; shared account stays.
 *  - Re-open App A      -> shared account still present + local 'logged_out'
 *                          -> show "Continue as <user>" instead of a full login.
 *  - "Not you?"         -> clears the shared account everywhere (full sign out).
 */

export type Account = {
  name: string;
  email: string;
  loginAt: number;
};

export type LaunchDecision =
  | { status: 'home'; account: Account }
  | { status: 'continue'; account: Account }
  | { status: 'login' };

const ACCOUNT_KEY = 'account';
const LOCAL_STATE_KEY = 'sessionState';

export async function getSharedAccount(): Promise<Account | null> {
  const raw = await getItem('shared', ACCOUNT_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as Account;
  } catch {
    return null;
  }
}

async function setSharedAccount(account: Account): Promise<void> {
  await setItem('shared', ACCOUNT_KEY, JSON.stringify(account));
}

async function clearSharedAccount(): Promise<void> {
  await removeItem('shared', ACCOUNT_KEY);
}

async function getLocalState(): Promise<string | null> {
  return getItem('local', LOCAL_STATE_KEY);
}

async function setLocalState(state: 'active' | 'logged_out'): Promise<void> {
  await setItem('local', LOCAL_STATE_KEY, state);
}

async function clearLocalState(): Promise<void> {
  await removeItem('local', LOCAL_STATE_KEY);
}

/** Decide which screen to show on launch (or whenever the app returns to foreground). */
export async function resolveLaunch(): Promise<LaunchDecision> {
  const account = await getSharedAccount();
  if (!account) {
    return { status: 'login' };
  }

  const localState = await getLocalState();
  if (localState === 'logged_out') {
    // Account still alive elsewhere, but the user deliberately logged out here.
    return { status: 'continue', account };
  }

  // Either already active here, or this app has never been used but a sibling is signed in.
  // Both cases: drop the user straight onto Home (silent SSO) and remember we're active.
  await setLocalState('active');
  return { status: 'home', account };
}

/** Fresh demo login from the Login screen. */
export async function login(name: string, email: string): Promise<Account> {
  const account: Account = { name, email, loginAt: Date.now() };
  await setSharedAccount(account);
  await setLocalState('active');
  return account;
}

/** "Continue as <user>" — re-activate this app against the existing shared account. */
export async function continueAs(): Promise<void> {
  await setLocalState('active');
}

/**
 * Log out of THIS app only. The shared account is intentionally left in place so other
 * sibling apps keep their session. Re-opening this app will show "Continue as <user>".
 */
export async function logoutLocal(): Promise<void> {
  await setLocalState('logged_out');
}

/** Full sign out across every sibling app ("Not you?" / "Sign out everywhere"). */
export async function signOutEverywhere(): Promise<void> {
  await clearSharedAccount();
  await clearLocalState();
}
