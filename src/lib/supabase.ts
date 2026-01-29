import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Fallback to hardcoded values if env vars not loaded (for Expo Go compatibility)
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://hzcyxnigmuavsswofwur.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6Y3l4bmlnbXVhdnNzd29md3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2ODgwMzgsImV4cCI6MjA4NTI2NDAzOH0.BbgvOwA-jKnk34-uIseomw-QdNc-jK0oQ8YlIsNNdT8';

// Debug: Log Supabase config
console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key loaded:', supabaseAnonKey ? 'Yes' : 'No');

const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          display_name: string | null;
          is_premium: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          display_name?: string | null;
          is_premium?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          display_name?: string | null;
          is_premium?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      groups: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          invite_code: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id: string;
          invite_code?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string;
          invite_code?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      group_members: {
        Row: {
          id: string;
          group_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          user_id: string;
          joined_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          user_id?: string;
          joined_at?: string;
        };
      };
      logs: {
        Row: {
          id: string;
          group_id: string | null;
          farter_user_id: string;
          logger_user_id: string;
          timestamp: string;
          confidence: 'low' | 'medium' | 'high';
          status: 'pending' | 'confirmed' | 'contested';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          group_id?: string | null;
          farter_user_id: string;
          logger_user_id: string;
          timestamp?: string;
          confidence?: 'low' | 'medium' | 'high';
          status?: 'pending' | 'confirmed' | 'contested';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string | null;
          farter_user_id?: string;
          logger_user_id?: string;
          timestamp?: string;
          confidence?: 'low' | 'medium' | 'high';
          status?: 'pending' | 'confirmed' | 'contested';
          created_at?: string;
          updated_at?: string;
        };
      };
      group_invites: {
        Row: {
          id: string;
          group_id: string;
          code: string;
          created_by: string;
          expires_at: string | null;
          max_uses: number | null;
          use_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          code?: string;
          created_by: string;
          expires_at?: string | null;
          max_uses?: number | null;
          use_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          code?: string;
          created_by?: string;
          expires_at?: string | null;
          max_uses?: number | null;
          use_count?: number;
          created_at?: string;
        };
      };
      group_resets: {
        Row: {
          id: string;
          group_id: string;
          reset_by: string;
          reset_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          reset_by: string;
          reset_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          reset_by?: string;
          reset_at?: string;
        };
      };
    };
  };
};
