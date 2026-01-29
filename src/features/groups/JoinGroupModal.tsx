import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSettingsStore, useGroupsStore } from '../../store';
import { getThemeColors, spacing, borderRadius } from '../../styles/theme';
import { Text, Button, Input } from '../../components';
import { t } from '../../i18n';
import { supabase } from '../../lib/supabase';

interface JoinGroupModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (groupId: string) => void;
}

export function JoinGroupModal({ visible, onClose, onSuccess }: JoinGroupModalProps) {
  const resolvedTheme = useSettingsStore((s) => s.getResolvedTheme());
  const colors = getThemeColors(resolvedTheme);
  const addGroup = useGroupsStore((s) => s.addGroup);

  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      setError(t('groups.invite.invalidCode'));
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error: joinError } = await supabase
        .rpc('join_group_by_invite', { invite_code_input: inviteCode.trim() });

      if (joinError) {
        console.error('Join group error:', joinError);
        setError(joinError.message);
        return;
      }

      if (data) {
        // Fetch the joined group details
        const { data: groupData } = await supabase
          .from('groups')
          .select('*, group_members(count)')
          .eq('id', data)
          .single();

        if (groupData) {
          const memberCount = groupData.group_members?.[0]?.count || 1;
          addGroup({
            id: groupData.id,
            name: groupData.name,
            ownerId: groupData.owner_id,
            inviteCode: groupData.invite_code,
            memberCount: memberCount,
            members: [],
            createdAt: groupData.created_at,
            updatedAt: groupData.updated_at,
          });
        }

        setInviteCode('');
        onSuccess(data);
      }
    } catch (err: any) {
      console.error('Join group exception:', err);
      setError(err?.message || 'Failed to join group');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setInviteCode('');
    setError('');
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
            <Text variant="titleLarge">{t('groups.joinGroup')}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Input
              label={t('groups.invite.enterCode')}
              placeholder={t('groups.invite.enterCodePlaceholder')}
              value={inviteCode}
              onChangeText={setInviteCode}
              autoFocus
              autoCapitalize="none"
              error={error}
            />

            <Button
              title={loading ? 'Joining...' : t('groups.invite.join')}
              onPress={handleJoin}
              loading={loading}
              disabled={loading}
              fullWidth
              style={styles.button}
            />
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
});
