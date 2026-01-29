import React from 'react';
import { Text as RNText, TextStyle, StyleSheet } from 'react-native';
import { useSettingsStore } from '../../store';
import { getThemeColors, typography } from '../../styles/theme';

type TypographyVariant = keyof typeof typography;

interface TextProps {
  children: React.ReactNode;
  variant?: TypographyVariant;
  color?: 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'error' | 'success' | 'warning';
  style?: TextStyle;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
}

export function Text({
  children,
  variant = 'bodyMedium',
  color = 'primary',
  style,
  numberOfLines,
  adjustsFontSizeToFit,
}: TextProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);

  const colorMap = {
    primary: colors.text,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    inverse: colors.textInverse,
    error: colors.error,
    success: colors.success,
    warning: colors.warning,
  };

  return (
    <RNText
      style={[typography[variant], { color: colorMap[color] }, style]}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
    >
      {children}
    </RNText>
  );
}
