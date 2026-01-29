import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSettingsStore } from '../store';
import { getThemeColors, borderRadius, spacing } from '../styles/theme';
import { Text } from './ui/Text';
import { t } from '../i18n';

interface DayChipsProps {
  data: { date: string; count: number }[];
}

const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function DayChips({ data }: DayChipsProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);

  return (
    <View style={styles.container}>
      {data.map((item, index) => {
        const date = new Date(item.date);
        const dayKey = WEEKDAY_KEYS[date.getDay()];
        const dayLabel = t(`weekdays.short.${dayKey}`);
        const isToday = index === data.length - 1;

        return (
          <View
            key={item.date}
            style={[
              styles.chip,
              {
                backgroundColor: isToday
                  ? colors.primary + '20'
                  : colors.backgroundSecondary,
                borderColor: isToday ? colors.primary : 'transparent',
              },
            ]}
          >
            <Text
              variant="labelSmall"
              color={isToday ? 'primary' : 'secondary'}
              style={{ color: isToday ? colors.primary : colors.textSecondary }}
            >
              {dayLabel}
            </Text>
            <Text
              variant="titleMedium"
              style={{
                color: item.count > 0 ? colors.text : colors.textTertiary,
              }}
            >
              {item.count}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 2,
  },
});
