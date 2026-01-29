import { create } from 'zustand';
import { FartLog } from './logsStore';

export interface Group {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  displayName: string | null;
  email: string;
  joinedAt: string;
  isOwner: boolean;
}

export interface GroupWithMembers extends Group {
  members: GroupMember[];
  memberCount: number;
}

interface GroupsState {
  groups: GroupWithMembers[];
  selectedGroupId: string | null;
  isLoading: boolean;
  error: string | null;

  setGroups: (groups: GroupWithMembers[]) => void;
  addGroup: (group: GroupWithMembers) => void;
  updateGroup: (id: string, updates: Partial<Group>) => void;
  removeGroup: (id: string) => void;
  setSelectedGroupId: (id: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  
  getSelectedGroup: () => GroupWithMembers | null;
  isGroupOwner: (groupId: string, userId: string) => boolean;
}

export const useGroupsStore = create<GroupsState>()((set, get) => ({
  groups: [],
  selectedGroupId: null,
  isLoading: false,
  error: null,

  setGroups: (groups) => set({ groups }),

  addGroup: (group) => {
    set((state) => ({
      groups: [...state.groups, group],
    }));
  },

  updateGroup: (id, updates) => {
    set((state) => ({
      groups: state.groups.map((group) =>
        group.id === id ? { ...group, ...updates, updatedAt: new Date().toISOString() } : group
      ),
    }));
  },

  removeGroup: (id) => {
    set((state) => ({
      groups: state.groups.filter((group) => group.id !== id),
      selectedGroupId: state.selectedGroupId === id ? null : state.selectedGroupId,
    }));
  },

  setSelectedGroupId: (id) => set({ selectedGroupId: id }),

  setIsLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  getSelectedGroup: () => {
    const { groups, selectedGroupId } = get();
    return groups.find((g) => g.id === selectedGroupId) || null;
  },

  isGroupOwner: (groupId, userId) => {
    const { groups } = get();
    const group = groups.find((g) => g.id === groupId);
    return group?.ownerId === userId;
  },
}));
