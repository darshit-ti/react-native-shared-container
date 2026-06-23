import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import { APP_ACCENT, APP_ID, APP_LABEL } from '../appInfo';
import { Account } from '../session/sessionStore';
import { colors, spacing } from '../theme';

type Props = {
  account: Account;
  onLogout: () => Promise<void> | void;
  onSignOutEverywhere: () => Promise<void> | void;
};

export default function HomeScreen({ account, onLogout, onSignOutEverywhere }: Props) {
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}>
      <View style={[styles.topbar, { backgroundColor: APP_ACCENT }]}>
        <Text style={styles.topbarText}>{APP_LABEL} · Home</Text>
      </View>

      <View style={styles.card}>
        <Avatar name={account.name} color={APP_ACCENT} size={80} />
        <Text style={styles.welcome}>Welcome back,</Text>
        <Text style={styles.name}>{account.name}</Text>
        <Text style={styles.email}>{account.email}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Session details</Text>
        <Row label="Signed in since" value={new Date(account.loginAt).toLocaleString()} />
        <Row label="Running app" value={APP_LABEL} />
        <Row label="Bundle / app id" value={APP_ID} />
        <Text style={styles.infoNote}>
          This session is shared. Open the sibling app and you'll land here directly — no
          login required.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: APP_ACCENT }]}
        onPress={() => run(onLogout)}
        disabled={busy}>
        <Text style={styles.buttonText}>Log out of {APP_LABEL}</Text>
      </TouchableOpacity>
      <Text style={styles.buttonHint}>
        Logs out here only. The sibling app keeps its session; re-opening this app will
        offer "Continue as {account.name.split(' ')[0]}".
      </Text>

      <TouchableOpacity
        style={styles.dangerButton}
        onPress={() => run(onSignOutEverywhere)}
        disabled={busy}>
        <Text style={styles.dangerText}>Sign out of all apps</Text>
      </TouchableOpacity>
      <Text style={styles.buttonHint}>
        Clears the shared account everywhere. Every sibling app returns to the login screen.
      </Text>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    paddingBottom: spacing.xl,
  },
  topbar: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  topbarText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.white,
    margin: spacing.md,
    borderRadius: 14,
    padding: spacing.lg,
    alignItems: 'center',
  },
  welcome: {
    fontSize: 14,
    color: colors.subtext,
    marginTop: spacing.md,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  email: {
    fontSize: 14,
    color: colors.subtext,
    marginTop: spacing.xs,
  },
  infoCard: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.md,
    borderRadius: 14,
    padding: spacing.lg,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    fontSize: 14,
    color: colors.subtext,
    flexShrink: 0,
    marginRight: spacing.md,
  },
  rowValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  infoNote: {
    fontSize: 12,
    color: colors.subtext,
    marginTop: spacing.md,
  },
  button: {
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonHint: {
    fontSize: 12,
    color: colors.subtext,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  dangerButton: {
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    borderRadius: 10,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  dangerText: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '700',
  },
});
