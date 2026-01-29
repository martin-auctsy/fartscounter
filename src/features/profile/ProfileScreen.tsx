import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Card } from '../../components';
import { t } from '../../i18n';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../i18n';
import { supabase } from '../../lib/supabase';
import { restorePurchases } from '../../lib/purchases';

interface ProfileScreenProps {
  onNavigateToPaywall: () => void;
}

export function ProfileScreen({ onNavigateToPaywall }: ProfileScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);

  const theme = useSettingsStore((s) => s.theme);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const dailyReminderEnabled = useSettingsStore((s) => s.dailyReminderEnabled);
  const setDailyReminderEnabled = useSettingsStore((s) => s.setDailyReminderEnabled);
  const preferredStreakType = useSettingsStore((s) => s.preferredStreakType);
  const setPreferredStreakType = useSettingsStore((s) => s.setPreferredStreakType);
  const devPremium = useSettingsStore((s) => s.devPremium);
  const toggleDevPremium = useSettingsStore((s) => s.toggleDevPremium);

  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  const [restoring, setRestoring] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);

  // Use devPremium toggle for testing, or actual profile premium status
  const isPremium = devPremium || (profile?.isPremium ?? false);

  const handleSignOut = () => {
    Alert.alert(
      t('profile.account.signOut'),
      t('profile.account.signOutConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('profile.account.signOut'),
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
            signOut();
          },
        },
      ]
    );
  };

  const handleRestorePurchases = async () => {
    setRestoring(true);
    try {
      const result = await restorePurchases();
      if (result.success && result.isPremium) {
        Alert.alert(t('common.done'), t('profile.premium.restored'));
      } else {
        Alert.alert(t('common.done'), t('profile.premium.noRestoreable'));
      }
    } catch (error) {
      Alert.alert(t('common.error'), t('errors.unknown'));
    } finally {
      setRestoring(false);
    }
  };

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    await setLanguage(lang);
    setShowLanguagePicker(false);
  };

  const renderSettingRow = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    value?: string,
    onPress?: () => void,
    rightElement?: React.ReactNode
  ) => (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress && !rightElement}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIcon, { backgroundColor: colors.primary + '15' }]}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.settingContent}>
        <Text variant="bodyMedium">{label}</Text>
        {value && (
          <Text variant="bodySmall" color="secondary">
            {value}
          </Text>
        )}
      </View>
      {rightElement || (
        onPress && <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text variant="headlineLarge">{t('profile.title')}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.premiumCard}>
          <View style={styles.premiumHeader}>
            <View
              style={[
                styles.premiumIcon,
                { backgroundColor: isPremium ? colors.success + '20' : colors.primary + '20' },
              ]}
            >
              <Ionicons
                name={isPremium ? 'checkmark-circle' : 'sparkles'}
                size={32}
                color={isPremium ? colors.success : colors.primary}
              />
            </View>
            <View style={styles.premiumInfo}>
              <Text variant="labelMedium" color="secondary">
                {t('profile.premium.status')}
              </Text>
              <Text
                variant="titleMedium"
                style={{ color: isPremium ? colors.success : colors.textSecondary }}
              >
                {isPremium ? t('profile.premium.active') : t('profile.premium.inactive')}
              </Text>
            </View>
          </View>
          {!isPremium && (
            <Button
              title={t('paywall.unlock')}
              onPress={onNavigateToPaywall}
              fullWidth
              style={styles.premiumButton}
            />
          )}
          <TouchableOpacity
            style={styles.restoreButton}
            onPress={handleRestorePurchases}
            disabled={restoring}
          >
            <Text variant="labelMedium" style={{ color: colors.primary }}>
              {restoring ? t('profile.premium.restoring') : t('profile.premium.restore')}
            </Text>
          </TouchableOpacity>
        </Card>

        <Card style={styles.section}>
          <Text variant="labelMedium" color="secondary" style={styles.sectionTitle}>
            {t('profile.settings.title')}
          </Text>

          {renderSettingRow(
            'language-outline',
            t('profile.settings.language'),
            t(`languages.${language}`),
            () => setShowLanguagePicker(!showLanguagePicker)
          )}

          {showLanguagePicker && (
            <View style={[styles.picker, { backgroundColor: colors.backgroundSecondary }]}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang}
                  style={[
                    styles.pickerOption,
                    language === lang && { backgroundColor: colors.primary + '15' },
                  ]}
                  onPress={() => handleLanguageChange(lang)}
                >
                  <Text
                    variant="bodyMedium"
                    style={{ color: language === lang ? colors.primary : colors.text }}
                  >
                    {t(`languages.${lang}`)}
                  </Text>
                  {language === lang && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {renderSettingRow(
            'moon-outline',
            t('profile.settings.theme'),
            theme === 'system'
              ? t('profile.settings.themeSystem')
              : theme === 'dark'
              ? t('profile.settings.themeDark')
              : t('profile.settings.themeLight'),
            () => setShowThemePicker(!showThemePicker)
          )}

          {showThemePicker && (
            <View style={[styles.picker, { backgroundColor: colors.backgroundSecondary }]}>
              {(['system', 'light', 'dark'] as const).map((themeOption) => (
                <TouchableOpacity
                  key={themeOption}
                  style={[
                    styles.pickerOption,
                    theme === themeOption && { backgroundColor: colors.primary + '15' },
                  ]}
                  onPress={() => {
                    setTheme(themeOption);
                    setShowThemePicker(false);
                  }}
                >
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme === themeOption ? colors.primary : colors.text }}
                  >
                    {themeOption === 'system'
                      ? t('profile.settings.themeSystem')
                      : themeOption === 'dark'
                      ? t('profile.settings.themeDark')
                      : t('profile.settings.themeLight')}
                  </Text>
                  {theme === themeOption && (
                    <Ionicons name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {renderSettingRow(
            'notifications-outline',
            t('profile.settings.notifications'),
            undefined,
            undefined,
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: colors.border, true: colors.primary + '50' }}
              thumbColor={notificationsEnabled ? colors.primary : colors.textTertiary}
            />
          )}

          {notificationsEnabled &&
            renderSettingRow(
              'alarm-outline',
              t('profile.settings.dailyReminder'),
              undefined,
              undefined,
              <Switch
                value={dailyReminderEnabled}
                onValueChange={setDailyReminderEnabled}
                trackColor={{ false: colors.border, true: colors.primary + '50' }}
                thumbColor={dailyReminderEnabled ? colors.primary : colors.textTertiary}
              />
            )}

          {renderSettingRow(
            'flame-outline',
            t('home.streak'),
            preferredStreakType === 'active'
              ? t('home.activeStreak')
              : t('home.cleanStreak'),
            () =>
              setPreferredStreakType(
                preferredStreakType === 'active' ? 'clean' : 'active'
              )
          )}
        </Card>

        <Card style={styles.section}>
          <Text variant="labelMedium" color="secondary" style={styles.sectionTitle}>
            {t('profile.account.title')}
          </Text>

          {renderSettingRow(
            'mail-outline',
            t('profile.account.email'),
            user?.email || ''
          )}

          {renderSettingRow(
            'log-out-outline',
            t('profile.account.signOut'),
            undefined,
            handleSignOut
          )}
        </Card>

        <Card style={styles.section}>
          <Text variant="labelMedium" color="secondary" style={styles.sectionTitle}>
            {t('profile.legal.title')}
          </Text>

          {renderSettingRow(
            'shield-outline',
            t('profile.legal.privacy'),
            undefined,
            () => {}
          )}

          {renderSettingRow(
            'document-text-outline',
            t('profile.legal.terms'),
            undefined,
            () => {}
          )}
        </Card>

        <Card style={styles.section}>
          <Text variant="labelMedium" color="secondary" style={styles.sectionTitle}>
            {t('profile.about.title')}
          </Text>

          {renderSettingRow(
            'information-circle-outline',
            t('profile.about.version'),
            '1.0.0'
          )}
        </Card>

        {/* DEV: Premium Toggle for Testing */}
        <Card style={styles.devSection}>
          <Text variant="labelMedium" style={{ color: colors.warning, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm }}>
            🛠️ DEV MODE
          </Text>

          {renderSettingRow(
            'sparkles',
            'Toggle Premium (Testing)',
            devPremium ? 'ON' : 'OFF',
            undefined,
            <Switch
              value={devPremium}
              onValueChange={toggleDevPremium}
              trackColor={{ false: colors.border, true: colors.success + '50' }}
              thumbColor={devPremium ? colors.success : colors.textTertiary}
            />
          )}
        </Card>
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
  premiumCard: {
    marginBottom: spacing.lg,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  premiumIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumInfo: {
    marginLeft: spacing.md,
  },
  premiumButton: {
    marginBottom: spacing.sm,
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
    padding: 0,
    overflow: 'hidden',
  },
  sectionTitle: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  picker: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  devSection: {
    marginBottom: spacing.lg,
    padding: 0,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
});
