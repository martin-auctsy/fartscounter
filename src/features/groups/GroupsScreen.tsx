import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useAuthStore, useGroupsStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Card } from '../../components';
import { t } from '../../i18n';

interface GroupsScreenProps {
  onNavigateToPaywall: () => void;
  onNavigateToGroup: (groupId: string) => void;
  onNavigateToCreateGroup: () => void;
  onNavigateToJoinGroup: () => void;
}

export function GroupsScreen({
  onNavigateToPaywall,
  onNavigateToGroup,
  onNavigateToCreateGroup,
  onNavigateToJoinGroup,
}: GroupsScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const profile = useAuthStore((s) => s.profile);
  const groups = useGroupsStore((s) => s.groups);
  const devPremium = useSettingsStore((s) => s.devPremium);

  // Use devPremium toggle OR actual profile premium status
  const isPremium = devPremium || (profile?.isPremium ?? false);

  if (!isPremium) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text variant="headlineLarge">{t('groups.title')}</Text>
        </View>
        <View style={styles.lockedContainer}>
          <View
            style={[
              styles.lockedIcon,
              { backgroundColor: colors.primary + '20' },
            ]}
          >
            <Ionicons name="lock-closed" size={48} color={colors.primary} />
          </View>
          <Text variant="headlineSmall" style={styles.lockedTitle}>
            {t('groups.locked.title')}
          </Text>
          <Text
            variant="bodyMedium"
            color="secondary"
            style={styles.lockedDescription}
          >
            {t('groups.locked.description')}
          </Text>
          <Button
            title={t('groups.locked.unlockButton')}
            onPress={onNavigateToPaywall}
            style={styles.unlockButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (groups.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text variant="headlineLarge">{t('groups.title')}</Text>
        </View>
        <View style={styles.emptyContainer}>
          <View
            style={[
              styles.emptyIcon,
              { backgroundColor: colors.primary + '20' },
            ]}
          >
            <Ionicons name="people-outline" size={48} color={colors.primary} />
          </View>
          <Text variant="headlineSmall" style={styles.emptyTitle}>
            {t('groups.empty.title')}
          </Text>
          <Text
            variant="bodyMedium"
            color="secondary"
            style={styles.emptyDescription}
          >
            {t('groups.empty.description')}
          </Text>
          <View style={styles.emptyButtons}>
            <Button
              title={t('groups.createGroup')}
              onPress={onNavigateToCreateGroup}
              fullWidth
            />
            <Button
              title={t('groups.joinGroup')}
              onPress={onNavigateToJoinGroup}
              variant="outline"
              fullWidth
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineLarge">{t('groups.title')}</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={onNavigateToCreateGroup}
        >
          <Ionicons name="add" size={24} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {groups.map((group) => (
          <TouchableOpacity
            key={group.id}
            onPress={() => onNavigateToGroup(group.id)}
            activeOpacity={0.7}
          >
            <Card style={styles.groupCard}>
              <View style={styles.groupHeader}>
                <View
                  style={[
                    styles.groupAvatar,
                    { backgroundColor: colors.primary + '20' },
                  ]}
                >
                  <Text variant="titleLarge" style={{ color: colors.primary }}>
                    {group.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.groupInfo}>
                  <Text variant="titleMedium">{group.name}</Text>
                  <Text variant="bodySmall" color="secondary">
                    {group.memberCount} {group.memberCount === 1 ? t('groups.member') : t('groups.members')}
                  </Text>
                </View>
                {group.ownerId === profile?.userId && (
                  <View
                    style={[
                      styles.ownerBadge,
                      { backgroundColor: colors.success + '20' },
                    ]}
                  >
                    <Text
                      variant="labelSmall"
                      style={{ color: colors.success }}
                    >
                      {t('groups.ownerBadge')}
                    </Text>
                  </View>
                )}
              </View>
            </Card>
          </TouchableOpacity>
        ))}

        <Button
          title={t('groups.joinGroup')}
          onPress={onNavigateToJoinGroup}
          variant="outline"
          style={styles.joinButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  lockedContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  lockedIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  lockedTitle: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  lockedDescription: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  unlockButton: {
    minWidth: 200,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  emptyButtons: {
    width: '100%',
    gap: spacing.md,
  },
  groupCard: {
    marginBottom: spacing.md,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  ownerBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  joinButton: {
    marginTop: spacing.md,
  },
});
