import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useSettingsStore } from '../../store';
import { getThemeColors, borderRadius, spacing, shadows } from '../../styles/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, style, elevated = false, padding = 'md' }: CardProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);

  const paddingValue = {
    none: 0,
    sm: spacing.sm,
    md: spacing.md,
    lg: spacing.lg,
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? colors.surfaceElevated : colors.surface,
          borderColor: colors.borderLight,
          padding: paddingValue[padding],
        },
        elevated && shadows.md,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
});
