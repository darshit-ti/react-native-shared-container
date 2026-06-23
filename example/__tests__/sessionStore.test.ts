import {
  continueAs,
  login,
  logoutLocal,
  resolveLaunch,
  signOutEverywhere,
} from '../src/session/sessionStore';
import { __reset, __setSharedRaw } from '../test/sharedSessionMock';

beforeEach(() => {
  __reset();
});

describe('shared session state machine (Facebook/Instagram-style SSO)', () => {
  test('fresh app with no account shows login', async () => {
    expect(await resolveLaunch()).toEqual({ status: 'login' });
  });

  test('logging in lands on home and persists the shared account', async () => {
    await login('Ada Lovelace', 'ada@example.com');
    const decision = await resolveLaunch();
    expect(decision.status).toBe('home');
    if (decision.status === 'home') {
      expect(decision.account.name).toBe('Ada Lovelace');
      expect(decision.account.email).toBe('ada@example.com');
    }
  });

  test('sibling app already signed in -> open this app goes straight to home (silent SSO)', async () => {
    // Simulate App A having written the shared account; App B has no local state yet.
    __setSharedRaw(
      'account',
      JSON.stringify({ name: 'Grace Hopper', email: 'grace@example.com', loginAt: 1 }),
    );
    const decision = await resolveLaunch();
    expect(decision.status).toBe('home');
  });

  test('local logout keeps the shared account and offers "continue as" next launch', async () => {
    await login('Ada Lovelace', 'ada@example.com');
    await logoutLocal();

    const decision = await resolveLaunch();
    expect(decision.status).toBe('continue');
    if (decision.status === 'continue') {
      expect(decision.account.name).toBe('Ada Lovelace');
    }
  });

  test('"continue as" re-activates the session -> back to home', async () => {
    await login('Ada Lovelace', 'ada@example.com');
    await logoutLocal();
    await continueAs();

    expect((await resolveLaunch()).status).toBe('home');
  });

  test('sign out everywhere clears the shared account -> full login', async () => {
    await login('Ada Lovelace', 'ada@example.com');
    await signOutEverywhere();

    expect(await resolveLaunch()).toEqual({ status: 'login' });
  });
});
