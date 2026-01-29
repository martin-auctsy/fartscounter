import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface Profile {
  id: string;
  userId: string;
  displayName: string | null;
  isPremium: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: User | null;
  profile: Profile | null;
  session: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  setSession: (session: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  setPremium: (isPremium: boolean) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      profile: null,
      session: null,
      isLoading: true,
      isAuthenticated: false,

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      setProfile: (profile) => set({ profile }),

      setSession: (session) => set({ session }),

      setIsLoading: (isLoading) => set({ isLoading }),

      setPremium: (isPremium) => {
        const { profile } = get();
        if (profile) {
          set({ profile: { ...profile, isPremium } });
        }
      },

      signOut: () => set({
        user: null,
        profile: null,
        session: null,
        isAuthenticated: false,
      }),
    }),
    {
      name: 'fartcounter-auth',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        profile: state.profile,
        session: state.session,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
