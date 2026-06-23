import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, AppStateStatus, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import LoginScreen from './src/screens/LoginScreen';
import ContinueScreen from './src/screens/ContinueScreen';
import HomeScreen from './src/screens/HomeScreen';
import {
  Account,
  LaunchDecision,
  continueAs,
  login,
  logoutLocal,
  resolveLaunch,
  signOutEverywhere,
} from './src/session/sessionStore';
import { initSharedSession } from './src/session/sharedConfig';
import { colors } from './src/theme';

type Screen =
  | { name: 'loading' }
  | { name: 'login' }
  | { name: 'continue'; account: Account }
  | { name: 'home'; account: Account };

function fromDecision(decision: LaunchDecision): Screen {
  switch (decision.status) {
    case 'home':
      return { name: 'home', account: decision.account };
    case 'continue':
      return { name: 'continue', account: decision.account };
    case 'login':
      return { name: 'login' };
  }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });
  const appState = useRef(AppState.currentState);

  const refresh = useCallback(async () => {
    // Register the shared-session peers / App Group before touching the `shared` scope.
    await initSharedSession();
    const decision = await resolveLaunch();
    setScreen(fromDecision(decision));
  }, []);

  // Initial launch.
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Re-resolve whenever we return to the foreground: a sibling app may have signed in or
  // out while we were backgrounded, and this is how the SSO state stays in sync.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        // Only react when the visible screen could be stale (a remote sign-out from Home,
        // or a sibling sign-in while we're showing Login).
        setScreen(prev => {
          if (prev.name === 'home' || prev.name === 'login') {
            refresh();
          }
          return prev;
        });
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [refresh]);

  const handleLogin = async (name: string, email: string) => {
    const account = await login(name, email);
    setScreen({ name: 'home', account });
  };

  const handleContinue = async (account: Account) => {
    await continueAs();
    setScreen({ name: 'home', account });
  };

  const handleUseAnotherAccount = async () => {
    await signOutEverywhere();
    setScreen({ name: 'login' });
  };

  const handleLogout = async () => {
    await logoutLocal();
    // Local logout, but the shared account survives -> "Continue as" next time.
    await refresh();
  };

  const handleSignOutEverywhere = async () => {
    await signOutEverywhere();
    setScreen({ name: 'login' });
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        {screen.name === 'loading' && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.subtext} />
        </View>
      )}
      {screen.name === 'login' && <LoginScreen onLogin={handleLogin} />}
      {screen.name === 'continue' && (
        <ContinueScreen
          account={screen.account}
          onContinue={() => handleContinue(screen.account)}
          onUseAnotherAccount={handleUseAnotherAccount}
        />
      )}
      {screen.name === 'home' && (
        <HomeScreen
          account={screen.account}
          onLogout={handleLogout}
          onSignOutEverywhere={handleSignOutEverywhere}
        />
      )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
