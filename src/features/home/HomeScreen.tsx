import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useSettingsStore, useLogsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing } from '../../styles/theme';
import {
  Text,
  Card,
  LogButton,
  StreakRing,
  UndoToast,
  ContextSwitcher,
  DayChips,
} from '../../components';
import { t } from '../../i18n';

export function HomeScreen() {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const preferredStreakType = useSettingsStore((s) => s.preferredStreakType);
  const colors = getThemeColors(resolvedTheme);

  const addSoloLog = useLogsStore((s) => s.addSoloLog);
  const undoLastLog = useLogsStore((s) => s.undoLastLog);
  const pendingUndo = useLogsStore((s) => s.pendingUndo);
  const getTodayCount = useLogsStore((s) => s.getTodayCount);
  const getLast7DaysCounts = useLogsStore((s) => s.getLast7DaysCounts);
  const getActiveStreak = useLogsStore((s) => s.getActiveStreak);
  const getCleanStreak = useLogsStore((s) => s.getCleanStreak);

  const [mode, setMode] = useState<'solo' | 'group'>('solo');
  const [todayCount, setTodayCount] = useState(0);
  const [last7Days, setLast7Days] = useState<{ date: string; count: number }[]>([]);
  const [activeStreak, setActiveStreak] = useState(0);
  const [cleanStreak, setCleanStreak] = useState(0);

  const refreshStats = useCallback(() => {
    setTodayCount(getTodayCount());
    setLast7Days(getLast7DaysCounts());
    setActiveStreak(getActiveStreak());
    setCleanStreak(getCleanStreak());
  }, [getTodayCount, getLast7DaysCounts, getActiveStreak, getCleanStreak]);

  useFocusEffect(
    useCallback(() => {
      refreshStats();
    }, [refreshStats])
  );

  const handleLog = () => {
    if (mode === 'solo') {
      addSoloLog();
      refreshStats();
    }
  };

  const handleUndo = () => {
    undoLastLog();
    refreshStats();
  };

  const currentStreak = preferredStreakType === 'active' ? activeStreak : cleanStreak;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text variant="headlineLarge">{t('home.title')}</Text>
        </View>

        <ContextSwitcher mode={mode} onModeChange={setMode} />

        <View style={styles.mainSection}>
          <View style={styles.streakContainer}>
            <StreakRing count={currentStreak} type={preferredStreakType} />
          </View>

          <View style={styles.buttonContainer}>
            <LogButton onPress={handleLog} />
          </View>

          <Card style={styles.todayCard}>
            <View style={styles.todayContent}>
              <Text variant="labelMedium" color="secondary">
                {t('home.todayCount')}
              </Text>
              <Text variant="displayMedium" style={{ color: colors.primary }}>
                {todayCount}
              </Text>
            </View>
          </Card>
        </View>

        <Card style={styles.weekCard}>
          <Text variant="titleSmall" color="secondary" style={styles.weekTitle}>
            {t('stats.last7Days')}
          </Text>
          <DayChips data={last7Days} />
        </Card>
      </ScrollView>

      <UndoToast
        visible={!!pendingUndo}
        onUndo={handleUndo}
        onDismiss={() => {}}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: 120,
  },
  header: {
    marginBottom: spacing.lg,
  },
  mainSection: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  streakContainer: {
    marginBottom: spacing.xl,
  },
  buttonContainer: {
    marginBottom: spacing.xl,
  },
  todayCard: {
    width: '100%',
  },
  todayContent: {
    alignItems: 'center',
  },
  weekCard: {
    marginTop: spacing.lg,
  },
  weekTitle: {
    marginBottom: spacing.md,
  },
});
