import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Button, Text, Card } from '../../components';
import { t } from '../../i18n';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type TrackingMode = 'solo' | 'together';
type Goal = 'reduce' | 'tracking' | 'curiosity';

interface OnboardingScreenProps {
  onComplete: (mode: TrackingMode) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const setHasCompletedOnboarding = useSettingsStore((s) => s.setHasCompletedOnboarding);
  
  const [currentPage, setCurrentPage] = useState(0);
  const [selectedMode, setSelectedMode] = useState<TrackingMode>('solo');
  const [selectedGoal, setSelectedGoal] = useState<Goal>('tracking');
  const flatListRef = useRef<FlatList>(null);

  const handleNext = () => {
    if (currentPage < 2) {
      flatListRef.current?.scrollToIndex({ index: currentPage + 1, animated: true });
      setCurrentPage(currentPage + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    setHasCompletedOnboarding(true);
    onComplete(selectedMode);
  };

  const handleEnableReminder = async () => {
    handleComplete();
  };

  const renderModeOption = (
    mode: TrackingMode,
    icon: keyof typeof Ionicons.glyphMap,
    titleKey: string,
    descKey: string
  ) => {
    const isSelected = selectedMode === mode;
    return (
      <TouchableOpacity
        style={[
          styles.optionCard,
          {
            backgroundColor: isSelected ? colors.primary + '15' : colors.backgroundSecondary,
            borderColor: isSelected ? colors.primary : colors.border,
          },
        ]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setSelectedMode(mode);
        }}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.optionIcon,
            { backgroundColor: isSelected ? colors.primary : colors.textTertiary },
          ]}
        >
          <Ionicons name={icon} size={24} color={colors.textInverse} />
        </View>
        <View style={styles.optionText}>
          <Text variant="titleMedium">{t(titleKey)}</Text>
          <Text variant="bodySmall" color="secondary">
            {t(descKey)}
          </Text>
        </View>
        <View
          style={[
            styles.radioOuter,
            { borderColor: isSelected ? colors.primary : colors.border },
          ]}
        >
          {isSelected && (
            <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderGoalOption = (
    goal: Goal,
    icon: keyof typeof Ionicons.glyphMap,
    titleKey: string,
    descKey: string
  ) => {
    const isSelected = selectedGoal === goal;
    return (
      <TouchableOpacity
        style={[
          styles.optionCard,
          {
            backgroundColor: isSelected ? colors.primary + '15' : colors.backgroundSecondary,
            borderColor: isSelected ? colors.primary : colors.border,
          },
        ]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setSelectedGoal(goal);
        }}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.optionIcon,
            { backgroundColor: isSelected ? colors.primary : colors.textTertiary },
          ]}
        >
          <Ionicons name={icon} size={24} color={colors.textInverse} />
        </View>
        <View style={styles.optionText}>
          <Text variant="titleMedium">{t(titleKey)}</Text>
          <Text variant="bodySmall" color="secondary">
            {t(descKey)}
          </Text>
        </View>
        <View
          style={[
            styles.radioOuter,
            { borderColor: isSelected ? colors.primary : colors.border },
          ]}
        >
          {isSelected && (
            <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const pages = [
    {
      key: 'mode',
      content: (
        <View style={styles.pageContent}>
          <Text variant="headlineMedium" style={styles.pageTitle}>
            {t('onboarding.screen1.title')}
          </Text>
          <View style={styles.options}>
            {renderModeOption(
              'solo',
              'person-outline',
              'onboarding.screen1.solo.title',
              'onboarding.screen1.solo.description'
            )}
            {renderModeOption(
              'together',
              'people-outline',
              'onboarding.screen1.together.title',
              'onboarding.screen1.together.description'
            )}
          </View>
          <Text variant="bodySmall" color="secondary" style={styles.note}>
            {t('onboarding.screen1.note')}
          </Text>
        </View>
      ),
    },
    {
      key: 'goal',
      content: (
        <View style={styles.pageContent}>
          <Text variant="headlineMedium" style={styles.pageTitle}>
            {t('onboarding.screen2.title')}
          </Text>
          <View style={styles.options}>
            {renderGoalOption(
              'reduce',
              'trending-down-outline',
              'onboarding.screen2.reduce.title',
              'onboarding.screen2.reduce.description'
            )}
            {renderGoalOption(
              'tracking',
              'analytics-outline',
              'onboarding.screen2.tracking.title',
              'onboarding.screen2.tracking.description'
            )}
            {renderGoalOption(
              'curiosity',
              'help-circle-outline',
              'onboarding.screen2.curiosity.title',
              'onboarding.screen2.curiosity.description'
            )}
          </View>
        </View>
      ),
    },
    {
      key: 'reminder',
      content: (
        <View style={styles.pageContent}>
          <View style={styles.reminderIcon}>
            <Ionicons name="notifications-outline" size={64} color={colors.primary} />
          </View>
          <Text variant="headlineMedium" style={styles.pageTitle}>
            {t('onboarding.screen3.title')}
          </Text>
          <Text variant="bodyMedium" color="secondary" style={styles.reminderDescription}>
            {t('onboarding.screen3.description')}
          </Text>
          <View style={styles.reminderButtons}>
            <Button
              title={t('onboarding.screen3.enable')}
              onPress={handleEnableReminder}
              fullWidth
            />
            <Button
              title={t('onboarding.screen3.noThanks')}
              onPress={handleComplete}
              variant="ghost"
              fullWidth
            />
          </View>
        </View>
      ),
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
          <Text variant="labelLarge" style={{ color: colors.primary }}>
            {t('onboarding.skip')}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => (
          <View style={styles.page}>{item.content}</View>
        )}
        onMomentumScrollEnd={(e) => {
          const page = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setCurrentPage(page);
        }}
      />

      <View style={styles.footer}>
        <View style={styles.pagination}>
          {pages.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    index === currentPage ? colors.primary : colors.border,
                  width: index === currentPage ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {currentPage < 2 && (
          <Button
            title={t('common.next')}
            onPress={handleNext}
            style={styles.nextButton}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  skipButton: {
    padding: spacing.sm,
  },
  page: {
    width: SCREEN_WIDTH,
    paddingHorizontal: spacing.lg,
  },
  pageContent: {
    flex: 1,
    justifyContent: 'center',
  },
  pageTitle: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  options: {
    gap: spacing.md,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  note: {
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  reminderIcon: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  reminderDescription: {
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  reminderButtons: {
    gap: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextButton: {
    alignSelf: 'center',
    minWidth: 120,
  },
});
