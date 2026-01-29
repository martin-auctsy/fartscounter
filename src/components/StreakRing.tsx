import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useSettingsStore } from '../store';
import { getThemeColors, spacing } from '../styles/theme';
import { Text } from './ui/Text';
import { t } from '../i18n';

interface StreakRingProps {
  count: number;
  type: 'active' | 'clean';
  maxDays?: number;
}

export function StreakRing({ count, type, maxDays = 30 }: StreakRingProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  
  const size = 140;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  
  const progress = useRef(new Animated.Value(0)).current;
  const [strokeDashoffset, setStrokeDashoffset] = React.useState(circumference);
  
  useEffect(() => {
    const targetProgress = Math.min(count / maxDays, 1);
    Animated.timing(progress, {
      toValue: targetProgress,
      duration: 1000,
      useNativeDriver: false,
    }).start();
    
    progress.addListener(({ value }) => {
      setStrokeDashoffset(circumference * (1 - value));
    });
    
    return () => progress.removeAllListeners();
  }, [count, maxDays, circumference]);

  const streakColor = type === 'active' ? colors.streakActive : colors.streakClean;
  const label = type === 'active' ? t('home.activeStreak') : t('home.cleanStreak');

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} style={styles.svg}>
        <Defs>
          <LinearGradient id="streakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={streakColor} stopOpacity="1" />
            <Stop offset="100%" stopColor={streakColor} stopOpacity="0.6" />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.borderLight}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#streakGradient)"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.content}>
        <Text variant="displaySmall" style={{ color: streakColor }}>
          {count}
        </Text>
        <Text variant="labelSmall" color="secondary">
          {t('home.days')}
        </Text>
      </View>
      <Text variant="labelSmall" color="secondary" style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  svg: {
    position: 'absolute',
  },
  content: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: spacing.sm,
  },
});
