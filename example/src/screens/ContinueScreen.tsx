import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import { APP_ACCENT, APP_LABEL } from '../appInfo';
import { Account } from '../session/sessionStore';
import { colors, spacing } from '../theme';

type Props = {
  account: Account;
  onContinue: () => Promise<void> | void;
  onUseAnotherAccount: () => Promise<void> | void;
};

export default function ContinueScreen({ account, onContinue, onUseAnotherAccount }: Props) {
  const [busy, setBusy] = useState<'continue' | 'switch' | null>(null);

  const run = async (which: 'continue' | 'switch', fn: () => Promise<void> | void) => {
    setBusy(which);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.badge, { backgroundColor: APP_ACCENT }]}>
        <Text style={styles.badgeText}>{APP_LABEL}</Text>
      </View>

      <Avatar name={account.name} color={APP_ACCENT} size={88} />
      <Text style={styles.name}>{account.name}</Text>
      <Text style={styles.email}>{account.email}</Text>
      <Text style={styles.hint}>
        You're still signed in on a sibling app. Continue without logging in again?
      </Text>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: APP_ACCENT }]}
        onPress={() => run('continue', onContinue)}
        disabled={busy !== null}>
        {busy === 'continue' ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.buttonText}>Continue as {account.name.split(' ')[0]}</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondary}
        onPress={() => run('switch', onUseAnotherAccount)}
        disabled={busy !== null}>
        {busy === 'switch' ? (
          <ActivityIndicator color={colors.subtext} />
        ) : (
          <Text style={styles.secondaryText}>Not you? Use another account</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    marginBottom: spacing.xl,
  },
  badgeText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.md,
  },
  email: {
    fontSize: 15,
    color: colors.subtext,
    marginTop: spacing.xs,
  },
  hint: {
    fontSize: 14,
    color: colors.subtext,
    textAlign: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  button: {
    width: '100%',
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  secondary: {
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  secondaryText: {
    color: colors.subtext,
    fontSize: 15,
    fontWeight: '600',
  },
});
