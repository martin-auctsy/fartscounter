import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useAuthStore } from '../store';
import { getThemeColors, layout } from '../styles/theme';
import { t } from '../i18n';
import {
  AuthScreen,
  OnboardingScreen,
  HomeScreen,
  GroupsScreen,
  GroupScreen,
  CreateGroupModal,
  JoinGroupModal,
  StatsScreen,
  ProfileScreen,
  PaywallScreen,
} from '../features';
import { supabase } from '../lib/supabase';

const Tab = createBottomTabNavigator();

export function AppNavigator() {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);
  const initializeSettings = useSettingsStore((s) => s.initializeSettings);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const setUser = useAuthStore((s) => s.setUser);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setIsLoading = useAuthStore((s) => s.setIsLoading);

  const [showOnboarding, setShowOnboarding] = useState(!hasCompletedOnboarding);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [showGroupDetail, setShowGroupDetail] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<'solo' | 'together' | null>(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    await initializeSettings();

    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      setUser({
        id: session.user.id,
        email: session.user.email || '',
        createdAt: session.user.created_at,
      });

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (profile) {
        setProfile({
          id: profile.id,
          userId: profile.user_id,
          displayName: profile.display_name,
          isPremium: profile.is_premium,
          createdAt: profile.created_at,
          updatedAt: profile.updated_at,
        });
      }
    }

    setIsLoading(false);

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email || '',
          createdAt: session.user.created_at,
        });

        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', session.user.id)
          .single();

        if (profile) {
          setProfile({
            id: profile.id,
            userId: profile.user_id,
            displayName: profile.display_name,
            isPremium: profile.is_premium,
            createdAt: profile.created_at,
            updatedAt: profile.updated_at,
          });
        }

        if (pendingMode === 'together') {
          setShowPaywall(true);
        }
        setPendingMode(null);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setProfile(null);
      }
    });
  };

  const handleOnboardingComplete = (mode: 'solo' | 'together') => {
    setShowOnboarding(false);
    if (mode === 'together' && !isAuthenticated) {
      setPendingMode('together');
    } else if (mode === 'together') {
      setShowPaywall(true);
    }
  };

  const handlePaywallClose = () => {
    setShowPaywall(false);
  };

  const handlePurchaseSuccess = () => {
    setShowPaywall(false);
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (showOnboarding && !hasCompletedOnboarding) {
    return <OnboardingScreen onComplete={handleOnboardingComplete} />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  if (showPaywall) {
    return (
      <PaywallScreen
        onClose={handlePaywallClose}
        onPurchaseSuccess={handlePurchaseSuccess}
      />
    );
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: layout.tabBarHeight,
            paddingBottom: 20,
            paddingTop: 10,
          },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textTertiary,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
          },
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap;

            switch (route.name) {
              case 'Home':
                iconName = focused ? 'home' : 'home-outline';
                break;
              case 'Groups':
                iconName = focused ? 'people' : 'people-outline';
                break;
              case 'Stats':
                iconName = focused ? 'stats-chart' : 'stats-chart-outline';
                break;
              case 'Profile':
                iconName = focused ? 'person' : 'person-outline';
                break;
              default:
                iconName = 'help-outline';
            }

            return <Ionicons name={iconName} size={24} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{ tabBarLabel: t('tabs.home') }}
        />
        <Tab.Screen
          name="Groups"
          options={{ tabBarLabel: t('tabs.groups') }}
        >
          {() => (
            <GroupsScreen
              onNavigateToPaywall={() => setShowPaywall(true)}
              onNavigateToGroup={(id) => {
                setSelectedGroupId(id);
                setShowGroupDetail(true);
              }}
              onNavigateToCreateGroup={() => setShowCreateGroup(true)}
              onNavigateToJoinGroup={() => setShowJoinGroup(true)}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Stats"
          options={{ tabBarLabel: t('tabs.stats') }}
        >
          {() => <StatsScreen onNavigateToPaywall={() => setShowPaywall(true)} />}
        </Tab.Screen>
        <Tab.Screen
          name="Profile"
          options={{ tabBarLabel: t('tabs.profile') }}
        >
          {() => <ProfileScreen onNavigateToPaywall={() => setShowPaywall(true)} />}
        </Tab.Screen>
      </Tab.Navigator>

      {/* Group Modals */}
      <CreateGroupModal
        visible={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onSuccess={(groupId) => {
          setShowCreateGroup(false);
          console.log('Group created:', groupId);
        }}
      />
      <JoinGroupModal
        visible={showJoinGroup}
        onClose={() => setShowJoinGroup(false)}
        onSuccess={(groupId) => {
          setShowJoinGroup(false);
          console.log('Joined group:', groupId);
        }}
      />
      {showGroupDetail && selectedGroupId && (
        <View style={StyleSheet.absoluteFill}>
          <GroupScreen
            groupId={selectedGroupId}
            onBack={() => {
              setShowGroupDetail(false);
              setSelectedGroupId(null);
            }}
            onLeaveGroup={() => {
              setShowGroupDetail(false);
              setSelectedGroupId(null);
            }}
          />
        </View>
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
