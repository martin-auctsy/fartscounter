import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PurchasesPackage } from 'react-native-purchases';
import { useSettingsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing, borderRadius, shadows } from '../../styles/theme';
import { Text, Button } from '../../components';
import { t } from '../../i18n';
import { getOfferings, purchasePackage, restorePurchases } from '../../lib/purchases';

interface PaywallScreenProps {
  onClose: () => void;
  onPurchaseSuccess: () => void;
}

export function PaywallScreen({ onClose, onPurchaseSuccess }: PaywallScreenProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const setPremium = useAuthStore((s) => s.setPremium);

  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    loadOfferings();
  }, []);

  const loadOfferings = async () => {
    const offerings = await getOfferings();
    setPackages(offerings);
  };

  const handlePurchase = async () => {
    if (packages.length === 0) return;

    setLoading(true);
    try {
      const result = await purchasePackage(packages[0]);
      if (result.success) {
        setPremium(true);
        onPurchaseSuccess();
      }
    } catch (error) {
      console.error('Purchase error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    setRestoring(true);
    try {
      const result = await restorePurchases();
      if (result.success && result.isPremium) {
        setPremium(true);
        onPurchaseSuccess();
      }
    } catch (error) {
      console.error('Restore error:', error);
    } finally {
      setRestoring(false);
    }
  };

  const features = [
    { key: 'groups', icon: 'people-outline' as const },
    { key: 'invites', icon: 'person-add-outline' as const },
    { key: 'analytics', icon: 'analytics-outline' as const },
    { key: 'export', icon: 'download-outline' as const },
    { key: 'recap', icon: 'calendar-outline' as const },
  ];

  const price = packages.length > 0 ? packages[0].product.priceString : '€4.99';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={28} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <LinearGradient
            colors={[colors.primaryGradientStart, colors.primaryGradientEnd] as const}
            style={styles.heroIcon}
          >
            <Ionicons name="sparkles" size={48} color={colors.textInverse} />
          </LinearGradient>
          <Text variant="headlineLarge" style={styles.title}>
            {t('paywall.title')}
          </Text>
          <Text variant="bodyLarge" color="secondary" style={styles.subtitle}>
            {t('paywall.subtitle')}
          </Text>
        </View>

        <View style={styles.featuresSection}>
          {features.map((feature) => (
            <View key={feature.key} style={styles.featureRow}>
              <View
                style={[
                  styles.featureIcon,
                  { backgroundColor: colors.primary + '15' },
                ]}
              >
                <Ionicons name={feature.icon} size={20} color={colors.primary} />
              </View>
              <Text variant="bodyMedium" style={styles.featureText}>
                {t(`paywall.features.${feature.key}`)}
              </Text>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.priceCard,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.primary },
            shadows.md,
          ]}
        >
          <View style={styles.priceHeader}>
            <Text variant="titleLarge">{t('paywall.lifetime')}</Text>
            <View
              style={[styles.priceBadge, { backgroundColor: colors.primary + '20' }]}
            >
              <Text variant="labelSmall" style={{ color: colors.primary }}>
                {t('paywall.oneTimePurchase')}
              </Text>
            </View>
          </View>
          <Text variant="displayMedium" style={{ color: colors.primary }}>
            {price}
          </Text>
        </View>

        <Button
          title={loading ? t('common.loading') : t('paywall.unlock')}
          onPress={handlePurchase}
          loading={loading}
          disabled={loading || packages.length === 0}
          fullWidth
          size="lg"
          style={styles.purchaseButton}
        />

        <Button
          title={t('paywall.maybeLater')}
          onPress={onClose}
          variant="ghost"
          fullWidth
          style={styles.laterButton}
        />

        <TouchableOpacity
          style={styles.restoreButton}
          onPress={handleRestore}
          disabled={restoring}
        >
          <Text variant="labelMedium" style={{ color: colors.primary }}>
            {restoring ? t('profile.premium.restoring') : t('paywall.restore')}
          </Text>
        </TouchableOpacity>

        <View style={styles.legalLinks}>
          <TouchableOpacity>
            <Text variant="bodySmall" color="tertiary">
              {t('paywall.terms')}
            </Text>
          </TouchableOpacity>
          <Text variant="bodySmall" color="tertiary">
            {' • '}
          </Text>
          <TouchableOpacity>
            <Text variant="bodySmall" color="tertiary">
              {t('paywall.privacy')}
            </Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  closeButton: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  heroIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    textAlign: 'center',
  },
  featuresSection: {
    marginBottom: spacing.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  featureText: {
    flex: 1,
  },
  priceCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.xl,
    borderWidth: 2,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  priceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  priceBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  purchaseButton: {
    marginBottom: spacing.md,
  },
  laterButton: {
    marginBottom: spacing.md,
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  legalLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
  },
});
