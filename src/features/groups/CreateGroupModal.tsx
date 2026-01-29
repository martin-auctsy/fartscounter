import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Share,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useGroupsStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Input } from '../../components';
import { t } from '../../i18n';
import { supabase } from '../../lib/supabase';

interface CreateGroupModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (groupId: string) => void;
}

export function CreateGroupModal({ visible, onClose, onSuccess }: CreateGroupModalProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const addGroup = useGroupsStore((s) => s.addGroup);

  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdGroup, setCreatedGroup] = useState<{ id: string; name: string; inviteCode: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCreate = async () => {
    if (!groupName.trim()) {
      setError('Please enter a group name');
      return;
    }

    setLoading(true);
    setError('');

    try {
      console.log('Creating group:', groupName.trim());
      
      // Try using the RPC function first
      const { data: rpcData, error: rpcError } = await supabase
        .rpc('create_group_with_owner', { group_name: groupName.trim() });

      console.log('RPC result:', rpcData, rpcError);

      if (rpcError) {
        console.error('RPC error, trying direct insert:', rpcError);
        
        // Fallback: Direct insert if RPC fails
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setError('Not authenticated');
          return;
        }

        // Create group directly
        const inviteCode = Math.random().toString(36).substring(2, 10);
        const { data: groupData, error: insertError } = await supabase
          .from('groups')
          .insert({
            name: groupName.trim(),
            owner_id: user.id,
            invite_code: inviteCode,
          })
          .select()
          .single();

        if (insertError) {
          console.error('Insert error:', insertError);
          setError(insertError.message);
          return;
        }

        if (groupData) {
          // Add user as member
          await supabase.from('group_members').insert({
            group_id: groupData.id,
            user_id: user.id,
          });

          const newGroup = {
            id: groupData.id,
            name: groupData.name,
            ownerId: groupData.owner_id,
            inviteCode: groupData.invite_code,
            memberCount: 1,
            members: [],
            createdAt: groupData.created_at,
            updatedAt: groupData.updated_at,
          };
          
          addGroup(newGroup);
          setCreatedGroup({
            id: groupData.id,
            name: groupData.name,
            inviteCode: groupData.invite_code,
          });
        }
        return;
      }

      if (rpcData) {
        // Fetch the created group details
        const { data: groupData, error: fetchError } = await supabase
          .from('groups')
          .select('*')
          .eq('id', rpcData)
          .single();

        console.log('Fetched group data:', groupData, fetchError);

        if (fetchError) {
          setError(fetchError.message);
          return;
        }

        if (groupData) {
          const newGroup = {
            id: groupData.id,
            name: groupData.name,
            ownerId: groupData.owner_id,
            inviteCode: groupData.invite_code,
            memberCount: 1,
            members: [],
            createdAt: groupData.created_at,
            updatedAt: groupData.updated_at,
          };
          
          addGroup(newGroup);
          setCreatedGroup({
            id: groupData.id,
            name: groupData.name,
            inviteCode: groupData.invite_code,
          });
        }
      } else {
        setError('No data returned from server');
      }
    } catch (err: any) {
      console.error('Create group exception:', err);
      setError(err?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (createdGroup?.inviteCode) {
      await Clipboard.setStringAsync(createdGroup.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (createdGroup) {
      try {
        await Share.share({
          message: `Join my FartCounter group "${createdGroup.name}"! Use invite code: ${createdGroup.inviteCode}`,
        });
      } catch (err) {
        console.error('Share error:', err);
      }
    }
  };

  const handleDone = () => {
    if (createdGroup) {
      onSuccess(createdGroup.id);
    }
    handleClose();
  };

  const handleClose = () => {
    setGroupName('');
    setError('');
    setCreatedGroup(null);
    setCopied(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={handleClose}
        />
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text variant="titleLarge">
              {createdGroup ? '🎉 Group Created!' : t('groups.createGroup')}
            </Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {!createdGroup ? (
              <>
                <Input
                  label={t('groups.groupName')}
                  placeholder={t('groups.groupNamePlaceholder')}
                  value={groupName}
                  onChangeText={setGroupName}
                  autoFocus
                  error={error}
                />

                <Button
                  title={loading ? 'Creating...' : t('groups.createGroup')}
                  onPress={handleCreate}
                  loading={loading}
                  disabled={loading}
                  fullWidth
                  style={styles.button}
                />
              </>
            ) : (
              <>
                <Text variant="bodyMedium" color="secondary" style={styles.successText}>
                  Share this invite code with friends to let them join your group:
                </Text>
                
                <View style={[styles.codeContainer, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text variant="headlineMedium" style={{ color: colors.primary, letterSpacing: 2 }}>
                    {createdGroup.inviteCode}
                  </Text>
                </View>

                <View style={styles.actionButtons}>
                  <Button
                    title={copied ? '✓ Copied!' : t('groups.invite.copyCode')}
                    onPress={handleCopyCode}
                    variant="outline"
                    style={styles.actionButton}
                  />
                  <Button
                    title={t('groups.invite.shareLink')}
                    onPress={handleShare}
                    variant="outline"
                    style={styles.actionButton}
                  />
                </View>

                <Button
                  title={t('common.done')}
                  onPress={handleDone}
                  fullWidth
                  style={styles.button}
                />
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  container: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  content: {
    padding: spacing.lg,
  },
  button: {
    marginTop: spacing.lg,
  },
  successText: {
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  codeContainer: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  actionButton: {
    flex: 1,
  },
});
