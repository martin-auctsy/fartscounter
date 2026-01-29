import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useSettingsStore, useGroupsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Card, Button } from '../../components';
import { t } from '../../i18n';
import { supabase } from '../../lib/supabase';

interface GroupScreenProps {
  groupId: string;
  onBack: () => void;
  onLeaveGroup: () => void;
}

interface LeaderboardEntry {
  userId: string;
  displayName: string;
  email: string;
  count: number;
  rank: number;
}

interface GroupStats {
  totalLogs: number;
  todayLogs: number;
  weekLogs: number;
  peakHour: string;
  peakDay: string;
}

export function GroupScreen({ groupId, onBack, onLeaveGroup }: GroupScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const groups = useGroupsStore((s) => s.groups);
  const profile = useAuthStore((s) => s.profile);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [stats, setStats] = useState<GroupStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'leaderboard' | 'stats'>('leaderboard');

  const group = groups.find(g => g.id === groupId);

  const fetchGroupData = useCallback(async () => {
    if (!groupId) return;

    try {
      // Fetch leaderboard - get all members with their log counts
      const { data: members, error: membersError } = await supabase
        .from('group_members')
        .select('user_id')
        .eq('group_id', groupId);

      if (membersError) {
        console.error('Error fetching members:', membersError);
      }

      if (members) {
        // Get log counts and profile info for each member
        const leaderboardData: LeaderboardEntry[] = [];
        
        for (const member of members) {
          // Get profile info
          const { data: profileData } = await supabase
            .from('profiles')
            .select('display_name, email')
            .eq('user_id', member.user_id)
            .single();

          // Get log count for this group
          const { count } = await supabase
            .from('logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', member.user_id)
            .eq('group_id', groupId);

          leaderboardData.push({
            userId: member.user_id,
            displayName: profileData?.display_name || 'Anonymous',
            email: profileData?.email || '',
            count: count || 0,
            rank: 0,
          });
        }

        // Sort by count and assign ranks
        leaderboardData.sort((a, b) => b.count - a.count);
        leaderboardData.forEach((entry, index) => {
          entry.rank = index + 1;
        });

        setLeaderboard(leaderboardData);

        // Calculate group stats
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const { count: totalLogs } = await supabase
          .from('logs')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', groupId);

        const { count: todayLogs } = await supabase
          .from('logs')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', groupId)
          .gte('created_at', todayStart.toISOString());

        const { count: weekLogs } = await supabase
          .from('logs')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', groupId)
          .gte('created_at', weekStart.toISOString());

        // Get logs for peak analysis
        const { data: allLogs } = await supabase
          .from('logs')
          .select('created_at')
          .eq('group_id', groupId);

        let peakHour = 'N/A';
        let peakDay = 'N/A';

        if (allLogs && allLogs.length > 0) {
          const hourCounts = new Array(24).fill(0);
          const dayCounts: { [key: string]: number } = {};
          const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

          allLogs.forEach(log => {
            const date = new Date(log.created_at);
            hourCounts[date.getHours()]++;
            const day = dayNames[date.getDay()];
            dayCounts[day] = (dayCounts[day] || 0) + 1;
          });

          const maxHour = hourCounts.indexOf(Math.max(...hourCounts));
          if (Math.max(...hourCounts) > 0) {
            const period = maxHour >= 12 ? 'PM' : 'AM';
            const displayHour = maxHour % 12 || 12;
            peakHour = `${displayHour}${period}`;
          }

          const dayEntries = Object.entries(dayCounts);
          if (dayEntries.length > 0) {
            const [topDay] = dayEntries.reduce((a, b) => a[1] > b[1] ? a : b);
            peakDay = topDay;
          }
        }

        setStats({
          totalLogs: totalLogs || 0,
          todayLogs: todayLogs || 0,
          weekLogs: weekLogs || 0,
          peakHour,
          peakDay,
        });
      }
    } catch (err) {
      console.error('Error fetching group data:', err);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroupData();
  }, [fetchGroupData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchGroupData();
    setRefreshing(false);
  };

  const handleCopyCode = async () => {
    if (group?.inviteCode) {
      await Clipboard.setStringAsync(group.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (group) {
      try {
        await Share.share({
          message: `Join my FartCounter group "${group.name}"! Use invite code: ${group.inviteCode}`,
        });
      } catch (err) {
        console.error('Share error:', err);
      }
    }
  };

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  if (!group) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Text>Group not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text variant="titleLarge">{group.name}</Text>
          <Text variant="bodySmall" color="secondary">
            {leaderboard.length} {leaderboard.length === 1 ? 'member' : 'members'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleShare}>
          <Ionicons name="share-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Invite Code Banner */}
      <TouchableOpacity
        style={[styles.inviteBanner, { backgroundColor: colors.primary + '15' }]}
        onPress={handleCopyCode}
      >
        <View style={styles.inviteContent}>
          <Text variant="labelSmall" color="secondary">Invite Code</Text>
          <Text variant="titleMedium" style={{ color: colors.primary, letterSpacing: 2 }}>
            {group.inviteCode}
          </Text>
        </View>
        <View style={[styles.copyButton, { backgroundColor: colors.primary }]}>
          <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={16} color="#fff" />
        </View>
      </TouchableOpacity>

      {/* Tab Switcher */}
      <View style={[styles.tabContainer, { backgroundColor: colors.backgroundSecondary }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'leaderboard' && { backgroundColor: colors.surface },
          ]}
          onPress={() => setActiveTab('leaderboard')}
        >
          <Ionicons
            name="trophy-outline"
            size={18}
            color={activeTab === 'leaderboard' ? colors.primary : colors.textSecondary}
          />
          <Text
            variant="labelMedium"
            style={{ color: activeTab === 'leaderboard' ? colors.primary : colors.textSecondary }}
          >
            Leaderboard
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'stats' && { backgroundColor: colors.surface },
          ]}
          onPress={() => setActiveTab('stats')}
        >
          <Ionicons
            name="stats-chart-outline"
            size={18}
            color={activeTab === 'stats' ? colors.primary : colors.textSecondary}
          />
          <Text
            variant="labelMedium"
            style={{ color: activeTab === 'stats' ? colors.primary : colors.textSecondary }}
          >
            Stats
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'leaderboard' ? (
          <>
            {/* Leaderboard */}
            {leaderboard.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Ionicons name="trophy-outline" size={48} color={colors.textTertiary} />
                <Text variant="bodyMedium" color="secondary" style={styles.emptyText}>
                  No logs yet! Start logging to see the leaderboard.
                </Text>
              </Card>
            ) : (
              leaderboard.map((entry) => (
                <Card
                  key={entry.userId}
                  style={StyleSheet.flatten([
                    styles.leaderboardCard,
                    entry.userId === profile?.userId && {
                      borderWidth: 2,
                      borderColor: colors.primary,
                    },
                  ])}
                >
                  <View style={styles.leaderboardRow}>
                    <View style={styles.rankContainer}>
                      <Text variant="titleLarge">
                        {getRankEmoji(entry.rank)}
                      </Text>
                    </View>
                    <View style={styles.memberInfo}>
                      <Text variant="titleSmall">
                        {entry.displayName}
                        {entry.userId === profile?.userId && ' (You)'}
                      </Text>
                      <Text variant="bodySmall" color="secondary">
                        {entry.email}
                      </Text>
                    </View>
                    <View style={styles.countContainer}>
                      <Text variant="headlineSmall" style={{ color: colors.primary }}>
                        {entry.count}
                      </Text>
                      <Text variant="labelSmall" color="secondary">
                        {entry.count === 1 ? 'fart' : 'farts'}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : (
          <>
            {/* Group Stats */}
            <View style={styles.statsGrid}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="flame" size={20} color={colors.primary} />
                </View>
                <Text variant="headlineSmall">{stats?.totalLogs || 0}</Text>
                <Text variant="labelSmall" color="secondary">Total</Text>
              </Card>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: colors.success + '20' }]}>
                  <Ionicons name="today" size={20} color={colors.success} />
                </View>
                <Text variant="headlineSmall">{stats?.todayLogs || 0}</Text>
                <Text variant="labelSmall" color="secondary">Today</Text>
              </Card>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: colors.secondary + '20' }]}>
                  <Ionicons name="calendar" size={20} color={colors.secondary} />
                </View>
                <Text variant="headlineSmall">{stats?.weekLogs || 0}</Text>
                <Text variant="labelSmall" color="secondary">This Week</Text>
              </Card>
            </View>

            <Card style={styles.peakCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>Peak Activity</Text>
              <View style={styles.peakRow}>
                <View style={styles.peakItem}>
                  <Ionicons name="time-outline" size={24} color={colors.primary} />
                  <Text variant="bodySmall" color="secondary">Peak Hour</Text>
                  <Text variant="titleMedium">{stats?.peakHour || 'N/A'}</Text>
                </View>
                <View style={styles.peakDivider} />
                <View style={styles.peakItem}>
                  <Ionicons name="calendar-outline" size={24} color={colors.secondary} />
                  <Text variant="bodySmall" color="secondary">Peak Day</Text>
                  <Text variant="titleMedium">{stats?.peakDay || 'N/A'}</Text>
                </View>
              </View>
            </Card>

            {/* Members List */}
            <Card style={styles.membersCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>Members</Text>
              {leaderboard.map((member) => (
                <View key={member.userId} style={styles.memberRow}>
                  <View style={[styles.memberAvatar, { backgroundColor: colors.primary + '20' }]}>
                    <Text variant="labelMedium" style={{ color: colors.primary }}>
                      {member.displayName.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.memberDetails}>
                    <Text variant="bodyMedium">
                      {member.displayName}
                      {member.userId === profile?.userId && ' (You)'}
                    </Text>
                    <Text variant="bodySmall" color="secondary">{member.count} farts</Text>
                  </View>
                  {member.userId === group.ownerId && (
                    <View style={[styles.ownerBadge, { backgroundColor: colors.success + '20' }]}>
                      <Text variant="labelSmall" style={{ color: colors.success }}>Owner</Text>
                    </View>
                  )}
                </View>
              ))}
            </Card>
          </>
        )}

        {/* Leave/Delete Group */}
        <Button
          title={group.ownerId === profile?.userId ? 'Delete Group' : 'Leave Group'}
          onPress={onLeaveGroup}
          variant="ghost"
          style={styles.leaveButton}
          textStyle={{ color: colors.error }}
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
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backButton: {
    marginRight: spacing.md,
  },
  headerTitle: {
    flex: 1,
  },
  inviteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
  },
  inviteContent: {
    flex: 1,
  },
  copyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: 4,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: 0,
    paddingBottom: 100,
  },
  emptyCard: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: spacing.md,
  },
  leaderboardCard: {
    marginBottom: spacing.sm,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankContainer: {
    width: 48,
    alignItems: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  countContainer: {
    alignItems: 'flex-end',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  peakCard: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  peakRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  peakItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  peakDivider: {
    width: 1,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  membersCard: {
    marginBottom: spacing.lg,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  memberDetails: {
    flex: 1,
  },
  ownerBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  leaveButton: {
    marginTop: spacing.lg,
  },
});
