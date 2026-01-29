import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useLogsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Card } from '../../components';
import { t } from '../../i18n';

interface StatsScreenProps {
  onNavigateToPaywall: () => void;
}

export function StatsScreen({ onNavigateToPaywall }: StatsScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const profile = useAuthStore((s) => s.profile);
  const devPremium = useSettingsStore((s) => s.devPremium);

  const soloLogs = useLogsStore((s) => s.soloLogs);
  const getTodayCount = useLogsStore((s) => s.getTodayCount);
  const getLast7DaysCounts = useLogsStore((s) => s.getLast7DaysCounts);
  const getActiveStreak = useLogsStore((s) => s.getActiveStreak);
  const getCleanStreak = useLogsStore((s) => s.getCleanStreak);

  const [todayCount, setTodayCount] = useState(0);
  const [last7Days, setLast7Days] = useState<{ date: string; count: number }[]>([]);
  const [activeStreak, setActiveStreak] = useState(0);
  const [cleanStreak, setCleanStreak] = useState(0);
  const [totalLogs, setTotalLogs] = useState(0);

  // Use devPremium toggle OR actual profile premium status
  const isPremium = devPremium || (profile?.isPremium ?? false);

  const refreshStats = useCallback(() => {
    setTodayCount(getTodayCount());
    setLast7Days(getLast7DaysCounts());
    setActiveStreak(getActiveStreak());
    setCleanStreak(getCleanStreak());
    setTotalLogs(soloLogs.length);
  }, [getTodayCount, getLast7DaysCounts, getActiveStreak, getCleanStreak, soloLogs]);

  useFocusEffect(
    useCallback(() => {
      refreshStats();
    }, [refreshStats])
  );

  const weekTotal = last7Days.reduce((sum, day) => sum + day.count, 0);
  const averagePerDay = last7Days.length > 0 ? (weekTotal / 7).toFixed(1) : '0';

  // Helper functions for analytics
  const getHourlyData = () => {
    const hourCounts = new Array(24).fill(0);
    soloLogs.forEach(log => {
      const hour = new Date(log.timestamp).getHours();
      hourCounts[hour]++;
    });
    return hourCounts;
  };

  const renderHourlyHeatmap = () => {
    const hourCounts = getHourlyData();
    const maxCount = Math.max(...hourCounts, 1);
    
    return (
      <View style={styles.heatmapGrid}>
        {hourCounts.map((count, hour) => {
          const opacity = count > 0 ? Math.max(0.2, count / maxCount) : 0.05;
          return (
            <View key={hour} style={styles.heatmapCell}>
              <View
                style={[
                  styles.heatmapBox,
                  { backgroundColor: `rgba(124, 58, 237, ${opacity})` },
                ]}
              />
              <Text variant="labelSmall" color="tertiary" style={styles.heatmapLabel}>
                {hour}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const getPeakHour = () => {
    const hourCounts = getHourlyData();
    const maxHour = hourCounts.indexOf(Math.max(...hourCounts));
    if (Math.max(...hourCounts) === 0) return 'N/A';
    const period = maxHour >= 12 ? 'PM' : 'AM';
    const displayHour = maxHour % 12 || 12;
    return `${displayHour}${period}`;
  };

  const getPeakDay = () => {
    const dayCounts: { [key: string]: number } = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    soloLogs.forEach(log => {
      const day = dayNames[new Date(log.timestamp).getDay()];
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    const entries = Object.entries(dayCounts);
    if (entries.length === 0) return 'N/A';
    const [peakDay] = entries.reduce((a, b) => a[1] > b[1] ? a : b);
    return peakDay;
  };

  const getMonthlyAverage = () => {
    if (soloLogs.length === 0) return '0';
    const firstLog = new Date(soloLogs[soloLogs.length - 1]?.timestamp || Date.now());
    const now = new Date();
    const months = Math.max(1, (now.getTime() - firstLog.getTime()) / (1000 * 60 * 60 * 24 * 30));
    return (soloLogs.length / months).toFixed(1);
  };

  const getWeeklyTrend = () => {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    
    const thisWeek = soloLogs.filter(log => new Date(log.timestamp) >= oneWeekAgo).length;
    const lastWeek = soloLogs.filter(log => {
      const date = new Date(log.timestamp);
      return date >= twoWeeksAgo && date < oneWeekAgo;
    }).length;
    
    const change = thisWeek - lastWeek;
    const percentage = lastWeek > 0 ? Math.round((change / lastWeek) * 100) : thisWeek > 0 ? 100 : 0;
    return { change, percentage };
  };

  const getMostInDay = () => {
    const dayCounts: { [key: string]: number } = {};
    soloLogs.forEach(log => {
      const day = new Date(log.timestamp).toDateString();
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    const max = Math.max(...Object.values(dayCounts), 0);
    return max || 0;
  };

  const getLongestStreak = () => {
    if (soloLogs.length === 0) return 0;
    
    const dates = [...new Set(soloLogs.map(log => 
      new Date(log.timestamp).toDateString()
    ))].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    
    let maxStreak = 1;
    let currentStreak = 1;
    
    for (let i = 1; i < dates.length; i++) {
      const prev = new Date(dates[i - 1]);
      const curr = new Date(dates[i]);
      const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
      
      if (diffDays === 1) {
        currentStreak++;
        maxStreak = Math.max(maxStreak, currentStreak);
      } else {
        currentStreak = 1;
      }
    }
    return maxStreak;
  };

  const getFirstLogDate = () => {
    if (soloLogs.length === 0) return 'N/A';
    const firstLog = soloLogs[soloLogs.length - 1];
    return new Date(firstLog.timestamp).toLocaleDateString();
  };

  const handleExport = () => {
    // TODO: Implement CSV export
    console.log('Export data');
  };

  const renderStatCard = (
    label: string,
    value: string | number,
    icon: keyof typeof Ionicons.glyphMap,
    color: string
  ) => (
    <Card style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text variant="displaySmall" style={{ color }}>
        {value}
      </Text>
      <Text variant="labelSmall" color="secondary">
        {label}
      </Text>
    </Card>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineLarge">{t('stats.title')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsGrid}>
          {renderStatCard(
            t('stats.today'),
            todayCount,
            'today-outline',
            colors.primary
          )}
          {renderStatCard(
            t('stats.thisWeek'),
            weekTotal,
            'calendar-outline',
            colors.secondary
          )}
          {renderStatCard(
            t('stats.currentStreak'),
            activeStreak,
            'flame-outline',
            colors.streakActive
          )}
          {renderStatCard(
            t('stats.totalLogs'),
            totalLogs,
            'analytics-outline',
            colors.accent
          )}
        </View>

        <Card style={styles.averageCard}>
          <View style={styles.averageContent}>
            <View>
              <Text variant="labelMedium" color="secondary">
                {t('stats.averagePerDay')}
              </Text>
              <Text variant="headlineLarge" style={{ color: colors.primary }}>
                {averagePerDay}
              </Text>
            </View>
            <View style={styles.streakInfo}>
              <View style={styles.streakRow}>
                <Ionicons
                  name="flame"
                  size={16}
                  color={colors.streakActive}
                />
                <Text variant="bodySmall" color="secondary">
                  {t('home.activeStreak')}: {activeStreak} {t('home.days')}
                </Text>
              </View>
              <View style={styles.streakRow}>
                <Ionicons
                  name="leaf"
                  size={16}
                  color={colors.streakClean}
                />
                <Text variant="bodySmall" color="secondary">
                  {t('home.cleanStreak')}: {cleanStreak} {t('home.days')}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {!isPremium && (
          <Card style={styles.premiumCard}>
            <View style={styles.premiumContent}>
              <View
                style={[
                  styles.premiumIcon,
                  { backgroundColor: colors.primary + '20' },
                ]}
              >
                <Ionicons name="sparkles" size={32} color={colors.primary} />
              </View>
              <Text variant="titleMedium" style={styles.premiumTitle}>
                {t('stats.premium.title')}
              </Text>
              <Text
                variant="bodySmall"
                color="secondary"
                style={styles.premiumDescription}
              >
                {t('stats.premium.description')}
              </Text>
              <Button
                title={t('stats.premium.unlock')}
                onPress={onNavigateToPaywall}
                size="sm"
              />
            </View>
          </Card>
        )}

        {isPremium && (
          <>
            {/* Hourly Heatmap */}
            <Card style={styles.heatmapCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>
                {t('stats.heatmap.title')}
              </Text>
              <View style={styles.heatmapContainer}>
                {renderHourlyHeatmap()}
              </View>
              <View style={styles.heatmapLegend}>
                <Text variant="labelSmall" color="tertiary">Less</Text>
                <View style={styles.legendColors}>
                  {[0.1, 0.3, 0.5, 0.7, 1].map((opacity, i) => (
                    <View
                      key={i}
                      style={[
                        styles.legendBox,
                        { backgroundColor: `rgba(124, 58, 237, ${opacity})` },
                      ]}
                    />
                  ))}
                </View>
                <Text variant="labelSmall" color="tertiary">More</Text>
              </View>
            </Card>

            {/* Peak Times */}
            <Card style={styles.peakTimesCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>
                {t('stats.peakTimes.title')}
              </Text>
              <View style={styles.peakTimesGrid}>
                <View style={styles.peakTimeItem}>
                  <View style={[styles.peakIcon, { backgroundColor: colors.primary + '20' }]}>
                    <Ionicons name="time-outline" size={20} color={colors.primary} />
                  </View>
                  <Text variant="labelSmall" color="secondary">{t('stats.peakTimes.peakHour')}</Text>
                  <Text variant="titleMedium">{getPeakHour()}</Text>
                </View>
                <View style={styles.peakTimeItem}>
                  <View style={[styles.peakIcon, { backgroundColor: colors.secondary + '20' }]}>
                    <Ionicons name="calendar-outline" size={20} color={colors.secondary} />
                  </View>
                  <Text variant="labelSmall" color="secondary">{t('stats.peakTimes.peakDay')}</Text>
                  <Text variant="titleMedium">{getPeakDay()}</Text>
                </View>
              </View>
            </Card>

            {/* Breakdown */}
            <Card style={styles.breakdownCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>
                {t('stats.breakdown.title')}
              </Text>
              <View style={styles.breakdownRow}>
                <Text variant="bodyMedium" color="secondary">
                  {t('stats.breakdown.self')}
                </Text>
                <Text variant="titleMedium">{totalLogs}</Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text variant="bodyMedium" color="secondary">
                  {t('stats.breakdown.witness')}
                </Text>
                <Text variant="titleMedium">0</Text>
              </View>
              <View style={[styles.breakdownRow, { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.sm }]}>
                <Text variant="bodyMedium" color="secondary">
                  Monthly Average
                </Text>
                <Text variant="titleMedium">{getMonthlyAverage()}</Text>
              </View>
            </Card>

            {/* Trends */}
            <Card style={styles.trendsCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>
                {t('stats.trends.title')}
              </Text>
              <View style={styles.trendItem}>
                <View style={styles.trendInfo}>
                  <Text variant="bodyMedium">This Week vs Last Week</Text>
                  <Text variant="bodySmall" color="secondary">
                    {getWeeklyTrend().change > 0 ? '+' : ''}{getWeeklyTrend().change} ({getWeeklyTrend().percentage}%)
                  </Text>
                </View>
                <View style={[styles.trendBadge, { backgroundColor: getWeeklyTrend().change >= 0 ? colors.streakActive + '20' : colors.streakClean + '20' }]}>
                  <Ionicons
                    name={getWeeklyTrend().change >= 0 ? 'trending-up' : 'trending-down'}
                    size={16}
                    color={getWeeklyTrend().change >= 0 ? colors.streakActive : colors.streakClean}
                  />
                </View>
              </View>
            </Card>

            {/* Records */}
            <Card style={styles.recordsCard}>
              <Text variant="titleSmall" style={styles.sectionTitle}>
                🏆 Personal Records
              </Text>
              <View style={styles.recordItem}>
                <Text variant="bodyMedium" color="secondary">Most in a Day</Text>
                <Text variant="titleMedium">{getMostInDay()}</Text>
              </View>
              <View style={styles.recordItem}>
                <Text variant="bodyMedium" color="secondary">Longest Streak</Text>
                <Text variant="titleMedium">{getLongestStreak()} days</Text>
              </View>
              <View style={styles.recordItem}>
                <Text variant="bodyMedium" color="secondary">First Log</Text>
                <Text variant="titleMedium">{getFirstLogDate()}</Text>
              </View>
            </Card>

            {/* Export */}
            <Card style={styles.exportCard}>
              <View style={styles.exportContent}>
                <View>
                  <Text variant="titleSmall">{t('stats.export.title')}</Text>
                  <Text variant="bodySmall" color="secondary">
                    Download your data as CSV
                  </Text>
                </View>
                <Button
                  title={t('stats.export.button')}
                  onPress={handleExport}
                  variant="outline"
                  size="sm"
                />
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: 0,
    paddingBottom: 100,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: spacing.md,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  averageCard: {
    marginBottom: spacing.lg,
  },
  averageContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  streakInfo: {
    gap: spacing.xs,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  premiumCard: {
    marginBottom: spacing.lg,
  },
  premiumContent: {
    alignItems: 'center',
  },
  premiumIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  premiumTitle: {
    marginBottom: spacing.xs,
  },
  premiumDescription: {
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  heatmapCard: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  heatmapPlaceholder: {
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.md,
  },
  breakdownCard: {
    marginBottom: spacing.lg,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  exportCard: {
    marginBottom: spacing.lg,
  },
  exportContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Heatmap styles
  heatmapContainer: {
    marginBottom: spacing.sm,
  },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  heatmapCell: {
    alignItems: 'center',
    width: '12%',
  },
  heatmapBox: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  heatmapLabel: {
    fontSize: 8,
    marginTop: 2,
  },
  heatmapLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  legendColors: {
    flexDirection: 'row',
    gap: 4,
  },
  legendBox: {
    width: 16,
    height: 16,
    borderRadius: 3,
  },
  // Peak times styles
  peakTimesCard: {
    marginBottom: spacing.lg,
  },
  peakTimesGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  peakTimeItem: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: borderRadius.md,
  },
  peakIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  // Trends styles
  trendsCard: {
    marginBottom: spacing.lg,
  },
  trendItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendInfo: {
    flex: 1,
  },
  trendBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Records styles
  recordsCard: {
    marginBottom: spacing.lg,
  },
  recordItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});
