import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useGroupsStore, useAuthStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Card } from '../../components';
import { t } from '../../i18n';
import { supabase } from '../../lib/supabase';

interface GroupDetailModalProps {
  visible: boolean;
  groupId: string | null;
  onClose: () => void;
}

export function GroupDetailModal({ visible, groupId, onClose }: GroupDetailModalProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const groups = useGroupsStore((s) => s.groups);
  const removeGroup = useGroupsStore((s) => s.removeGroup);
  const profile = useAuthStore((s) => s.profile);

  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const group = groups.find(g => g.id === groupId);
  const isOwner = group?.ownerId === profile?.userId;

  const handleCopyCode = async () => {
    if (group?.inviteCode) {
      await Clipboard.setStringAsync(group.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (group) {
      try {
        await Share.share({
          message: `Join my FartCounter group "${group.name}"! Use invite code: ${group.inviteCode}`,
        });
      } catch (err) {
        console.error('Share error:', err);
      }
    }
  };

  const handleLeaveGroup = () => {
    Alert.alert(
      t('groups.settings.leaveGroup'),
      t('groups.settings.leaveConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('groups.settings.leaveGroup'),
          style: 'destructive',
          onPress: async () => {
            if (!group) return;
            setLoading(true);
            try {
              const { error } = await supabase
                .from('group_members')
                .delete()
                .eq('group_id', group.id)
                .eq('user_id', profile?.userId);

              if (!error) {
                removeGroup(group.id);
                onClose();
              }
            } catch (err) {
              console.error('Leave group error:', err);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteGroup = () => {
    Alert.alert(
      t('groups.settings.deleteGroup'),
      t('groups.settings.deleteConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            if (!group) return;
            setLoading(true);
            try {
              const { error } = await supabase
                .from('groups')
                .delete()
                .eq('id', group.id);

              if (!error) {
                removeGroup(group.id);
                onClose();
              }
            } catch (err) {
              console.error('Delete group error:', err);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (!group) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <View style={[styles.groupAvatar, { backgroundColor: colors.primary + '20' }]}>
              <Text variant="headlineMedium" style={{ color: colors.primary }}>
                {group.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text variant="titleLarge" style={styles.groupName}>{group.name}</Text>
            <Text variant="bodySmall" color="secondary">
              {group.memberCount} {group.memberCount === 1 ? t('groups.member') : t('groups.members')}
            </Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Card style={styles.inviteCard}>
              <Text variant="labelMedium" color="secondary" style={styles.inviteLabel}>
                {t('groups.invite.title')}
              </Text>
              <Text variant="bodySmall" color="secondary" style={styles.inviteDescription}>
                {t('groups.invite.description')}
              </Text>
              
              <View style={[styles.codeContainer, { backgroundColor: colors.backgroundSecondary }]}>
                <Text variant="headlineMedium" style={{ color: colors.primary, letterSpacing: 2 }}>
                  {group.inviteCode}
                </Text>
              </View>

              <View style={styles.actionButtons}>
                <Button
                  title={copied ? '✓ Copied!' : t('groups.invite.copyCode')}
                  onPress={handleCopyCode}
                  variant="outline"
                  size="sm"
                  style={styles.actionButton}
                />
                <Button
                  title={t('groups.invite.shareLink')}
                  onPress={handleShare}
                  variant="outline"
                  size="sm"
                  style={styles.actionButton}
                />
              </View>
            </Card>

            <View style={styles.dangerZone}>
              {isOwner ? (
                <Button
                  title={t('groups.settings.deleteGroup')}
                  onPress={handleDeleteGroup}
                  variant="ghost"
                  loading={loading}
                  style={styles.dangerButton}
                  textStyle={{ color: colors.error }}
                />
              ) : (
                <Button
                  title={t('groups.settings.leaveGroup')}
                  onPress={handleLeaveGroup}
                  variant="ghost"
                  loading={loading}
                  style={styles.dangerButton}
                  textStyle={{ color: colors.error }}
                />
              )}
            </View>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  header: {
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  groupAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  groupName: {
    marginBottom: spacing.xs,
  },
  closeButton: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
  },
  content: {
    padding: spacing.lg,
  },
  inviteCard: {
    marginBottom: spacing.lg,
  },
  inviteLabel: {
    marginBottom: spacing.xs,
  },
  inviteDescription: {
    marginBottom: spacing.md,
  },
  codeContainer: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  dangerZone: {
    marginTop: spacing.md,
  },
  dangerButton: {
    alignSelf: 'center',
  },
});
