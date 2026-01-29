import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Confidence = 'low' | 'medium' | 'high';
export type LogStatus = 'pending' | 'confirmed' | 'contested';

export interface FartLog {
  id: string;
  groupId: string | null;
  farterUserId: string;
  loggerUserId: string;
  timestamp: string;
  confidence: Confidence;
  status: LogStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SoloLog {
  id: string;
  timestamp: string;
  confidence: Confidence;
  createdAt: string;
}

interface LogsState {
  soloLogs: SoloLog[];
  recentGroupLogs: FartLog[];
  pendingUndo: SoloLog | null;
  undoTimeoutId: NodeJS.Timeout | null;

  addSoloLog: (confidence?: Confidence) => SoloLog;
  removeSoloLog: (id: string) => void;
  undoLastLog: () => void;
  setPendingUndo: (log: SoloLog | null) => void;
  clearPendingUndo: () => void;
  setRecentGroupLogs: (logs: FartLog[]) => void;
  addGroupLog: (log: FartLog) => void;
  updateGroupLogStatus: (id: string, status: LogStatus) => void;

  getTodayCount: () => number;
  getLast7DaysCounts: () => { date: string; count: number }[];
  getActiveStreak: () => number;
  getCleanStreak: () => number;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function getDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

function getDaysBetween(date1: Date, date2: Date): number {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date1.getTime() - date2.getTime()) / oneDay));
}

export const useLogsStore = create<LogsState>()(
  persist(
    (set, get) => ({
      soloLogs: [],
      recentGroupLogs: [],
      pendingUndo: null,
      undoTimeoutId: null,

      addSoloLog: (confidence = 'medium') => {
        const now = new Date();
        const newLog: SoloLog = {
          id: generateId(),
          timestamp: now.toISOString(),
          confidence,
          createdAt: now.toISOString(),
        };

        set((state) => ({
          soloLogs: [...state.soloLogs, newLog],
          pendingUndo: newLog,
        }));

        const { undoTimeoutId } = get();
        if (undoTimeoutId) {
          clearTimeout(undoTimeoutId);
        }

        const timeoutId = setTimeout(() => {
          set({ pendingUndo: null, undoTimeoutId: null });
        }, 10000);

        set({ undoTimeoutId: timeoutId });

        return newLog;
      },

      removeSoloLog: (id) => {
        set((state) => ({
          soloLogs: state.soloLogs.filter((log) => log.id !== id),
        }));
      },

      undoLastLog: () => {
        const { pendingUndo, undoTimeoutId } = get();
        if (pendingUndo) {
          if (undoTimeoutId) {
            clearTimeout(undoTimeoutId);
          }
          set((state) => ({
            soloLogs: state.soloLogs.filter((log) => log.id !== pendingUndo.id),
            pendingUndo: null,
            undoTimeoutId: null,
          }));
        }
      },

      setPendingUndo: (log) => set({ pendingUndo: log }),

      clearPendingUndo: () => {
        const { undoTimeoutId } = get();
        if (undoTimeoutId) {
          clearTimeout(undoTimeoutId);
        }
        set({ pendingUndo: null, undoTimeoutId: null });
      },

      setRecentGroupLogs: (logs) => set({ recentGroupLogs: logs }),

      addGroupLog: (log) => {
        set((state) => ({
          recentGroupLogs: [log, ...state.recentGroupLogs].slice(0, 100),
        }));
      },

      updateGroupLogStatus: (id, status) => {
        set((state) => ({
          recentGroupLogs: state.recentGroupLogs.map((log) =>
            log.id === id ? { ...log, status, updatedAt: new Date().toISOString() } : log
          ),
        }));
      },

      getTodayCount: () => {
        const { soloLogs } = get();
        const today = getDateString(new Date());
        return soloLogs.filter((log) => getDateString(new Date(log.timestamp)) === today).length;
      },

      getLast7DaysCounts: () => {
        const { soloLogs } = get();
        const result: { date: string; count: number }[] = [];
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(date.getDate() - i);
          const dateStr = getDateString(date);
          const count = soloLogs.filter(
            (log) => getDateString(new Date(log.timestamp)) === dateStr
          ).length;
          result.push({ date: dateStr, count });
        }

        return result;
      },

      getActiveStreak: () => {
        const { soloLogs } = get();
        if (soloLogs.length === 0) return 0;

        const logDates = new Set(
          soloLogs.map((log) => getDateString(new Date(log.timestamp)))
        );

        const today = new Date();
        let streak = 0;
        let currentDate = new Date(today);

        const todayStr = getDateString(today);
        if (!logDates.has(todayStr)) {
          currentDate.setDate(currentDate.getDate() - 1);
        }

        while (true) {
          const dateStr = getDateString(currentDate);
          if (logDates.has(dateStr)) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
          } else {
            break;
          }
        }

        return streak;
      },

      getCleanStreak: () => {
        const { soloLogs } = get();
        const today = new Date();
        const todayStr = getDateString(today);

        const logDates = new Set(
          soloLogs.map((log) => getDateString(new Date(log.timestamp)))
        );

        if (logDates.has(todayStr)) {
          return 0;
        }

        let streak = 0;
        let currentDate = new Date(today);

        while (true) {
          const dateStr = getDateString(currentDate);
          if (!logDates.has(dateStr)) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
            if (streak > 365) break;
          } else {
            break;
          }
        }

        return streak;
      },
    }),
    {
      name: 'fartcounter-logs',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        soloLogs: state.soloLogs,
      }),
    }
  )
);
