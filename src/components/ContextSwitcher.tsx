import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useSettingsStore, useGroupsStore } from '../store';
import { getThemeColors, borderRadius, spacing } from '../styles/theme';
import { Text } from './ui/Text';
import { t } from '../i18n';

interface ContextSwitcherProps {
  mode: 'solo' | 'group';
  onModeChange: (mode: 'solo' | 'group') => void;
}

export function ContextSwitcher({ mode, onModeChange }: ContextSwitcherProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const selectedGroup = useGroupsStore((s) => s.getSelectedGroup());
  
  const indicatorPosition = useRef(new Animated.Value(mode === 'solo' ? 0 : 100)).current;

  useEffect(() => {
    Animated.timing(indicatorPosition, {
      toValue: mode === 'solo' ? 0 : 100,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [mode]);

  const indicatorStyle = {
    transform: [{ translateX: indicatorPosition }],
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.switchContainer,
          { backgroundColor: colors.backgroundSecondary },
        ]}
      >
        <Animated.View
          style={[
            styles.indicator,
            { backgroundColor: colors.primary },
            indicatorStyle,
          ]}
        />
        <TouchableOpacity
          style={styles.option}
          onPress={() => onModeChange('solo')}
          activeOpacity={0.7}
        >
          <Text
            variant="labelMedium"
            style={{
              color: mode === 'solo' ? colors.textInverse : colors.textSecondary,
            }}
          >
            {t('home.soloMode')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.option}
          onPress={() => onModeChange('group')}
          activeOpacity={0.7}
        >
          <Text
            variant="labelMedium"
            style={{
              color: mode === 'group' ? colors.textInverse : colors.textSecondary,
            }}
          >
            {t('home.groupMode')}
          </Text>
        </TouchableOpacity>
      </View>
      {mode === 'group' && selectedGroup && (
        <Text variant="bodySmall" color="secondary" style={styles.groupName}>
          {selectedGroup.name}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  switchContainer: {
    flexDirection: 'row',
    borderRadius: borderRadius.full,
    padding: 4,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    width: 100,
    height: '100%',
    borderRadius: borderRadius.full,
    top: 4,
    left: 4,
  },
  option: {
    width: 100,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  groupName: {
    marginTop: spacing.sm,
  },
});
