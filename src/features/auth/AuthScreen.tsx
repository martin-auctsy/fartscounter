import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSettingsStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Button, Text, Input } from '../../components';
import { t } from '../../i18n';
import { supabase } from '../../lib/supabase';

type AuthMode = 'signIn' | 'signUp';

export function AuthScreen() {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSignIn = async () => {
    setError('');
    
    if (!validateEmail(email)) {
      setError(t('auth.error.invalidEmail'));
      return;
    }

    if (password.length < 6) {
      setError(t('auth.error.passwordTooShort'));
      return;
    }

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        console.error('Sign in error:', signInError.message);
        setError(signInError.message);
        return;
      }
    } catch (err: any) {
      console.error('Sign in exception:', err);
      setError(err?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setError('');
    
    if (!validateEmail(email)) {
      setError(t('auth.error.invalidEmail'));
      return;
    }

    if (password.length < 6) {
      setError(t('auth.error.passwordTooShort'));
      return;
    }

    setLoading(true);
    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) {
        console.error('Sign up error:', signUpError.message);
        setError(signUpError.message);
        return;
      }

      // Auto sign in after signup
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
      }
    } catch (err: any) {
      console.error('Sign up exception:', err);
      setError(err?.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setMode(mode === 'signIn' ? 'signUp' : 'signIn');
    setError('');
  };

  return (
    <LinearGradient
      colors={[colors.primaryGradientStart, colors.primaryGradientEnd] as const}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text variant="displaySmall" color="inverse" style={styles.title}>
                {t('auth.title')}
              </Text>
              <Text variant="bodyLarge" color="inverse" style={styles.subtitle}>
                {t('auth.subtitle')}
              </Text>
            </View>

            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface },
              ]}
            >
              <Input
                label={t('auth.email')}
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Input
                label={t('auth.password')}
                placeholder={t('auth.passwordPlaceholder')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                error={error}
              />
              <Button
                title={loading 
                  ? (mode === 'signIn' ? t('auth.signingIn') : t('auth.signingUp'))
                  : (mode === 'signIn' ? t('auth.signIn') : t('auth.signUp'))
                }
                onPress={mode === 'signIn' ? handleSignIn : handleSignUp}
                loading={loading}
                disabled={loading}
                fullWidth
                style={styles.button}
              />
              <TouchableOpacity onPress={toggleMode} style={styles.toggleButton}>
                <Text variant="bodyMedium" color="secondary">
                  {mode === 'signIn' ? t('auth.noAccount') : t('auth.hasAccount')}
                </Text>
                <Text variant="labelMedium" style={{ color: colors.primary, marginLeft: 4 }}>
                  {mode === 'signIn' ? t('auth.signUp') : t('auth.signIn')}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    marginBottom: spacing.sm,
  },
  subtitle: {
    opacity: 0.9,
  },
  card: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  button: {
    marginTop: spacing.lg,
  },
  checkEmailContent: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  checkEmailTitle: {
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  checkEmailDescription: {
    textAlign: 'center',
  },
  toggleButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
  },
});
