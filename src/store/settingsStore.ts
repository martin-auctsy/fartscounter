import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { Theme } from '../styles/theme';
import { SupportedLanguage, setLanguage as setI18nLanguage, initializeLanguage } from '../i18n';

interface SettingsState {
  theme: Theme;
  language: SupportedLanguage;
  notificationsEnabled: boolean;
  dailyReminderEnabled: boolean;
  reminderTime: string;
  hasCompletedOnboarding: boolean;
  preferredStreakType: 'active' | 'clean';
  devPremium: boolean; // DEV: Toggle premium for testing
  
  setTheme: (theme: Theme) => void;
  setLanguage: (language: SupportedLanguage) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => void;
  setDailyReminderEnabled: (enabled: boolean) => void;
  setReminderTime: (time: string) => void;
  setHasCompletedOnboarding: (completed: boolean) => void;
  setPreferredStreakType: (type: 'active' | 'clean') => void;
  setDevPremium: (premium: boolean) => void;
  toggleDevPremium: () => void;
  getResolvedTheme: () => 'light' | 'dark';
  initializeSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      language: 'en',
      notificationsEnabled: false,
      dailyReminderEnabled: false,
      reminderTime: '20:00',
      hasCompletedOnboarding: false,
      preferredStreakType: 'active',
      devPremium: false,

      setTheme: (theme) => set({ theme }),

      setLanguage: async (language) => {
        await setI18nLanguage(language);
        set({ language });
      },

      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),

      setDailyReminderEnabled: (enabled) => set({ dailyReminderEnabled: enabled }),

      setReminderTime: (time) => set({ reminderTime: time }),

      setHasCompletedOnboarding: (completed) => set({ hasCompletedOnboarding: completed }),

      setPreferredStreakType: (type) => set({ preferredStreakType: type }),

      setDevPremium: (premium) => set({ devPremium: premium }),
      
      toggleDevPremium: () => set((state) => ({ devPremium: !state.devPremium })),

      getResolvedTheme: () => {
        const { theme } = get();
        if (theme === 'system') {
          return Appearance.getColorScheme() || 'light';
        }
        return theme;
      },

      initializeSettings: async () => {
        const language = await initializeLanguage();
        set({ language });
      },
    }),
    {
      name: 'fartcounter-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
        notificationsEnabled: state.notificationsEnabled,
        dailyReminderEnabled: state.dailyReminderEnabled,
        reminderTime: state.reminderTime,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        preferredStreakType: state.preferredStreakType,
        devPremium: state.devPremium,
      }),
    }
  )
);
