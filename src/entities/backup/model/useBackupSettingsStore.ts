import { tauriStorage } from "@/shared/lib/storage";
import { create } from "zustand";
import { createJSONStorage } from "zustand/middleware";
import { persist } from "zustand/middleware";
import { Schedule } from "./types";

interface BackupSettingsState {
    schedule: Schedule;
    time: string;
    backupDir?: string;
    maxBackups: number;
    lastAutoBackupDate: string | null;

    setSchedule: (schedule: Schedule) => void;
    setTime: (time: string) => void;
    setBackupDir: (backupDir: string) => void;
    setMaxBackups: (maxBackups: number) => void;
    updateSettings: (settings: Partial<PersistedBackupSettings>) => void;
    setLastAutoBackupDate: (date: string) => void;
}

type PersistedBackupSettings = Pick<
    BackupSettingsState,
    "schedule" | "time" | "backupDir" | "maxBackups" | "lastAutoBackupDate"
>;

export const useBackupSettingsStore = create<BackupSettingsState>()(
    persist<BackupSettingsState, [], [], PersistedBackupSettings>(
        (set) => ({
            schedule: Schedule.Off,
            time: "18:00",
            backupDir: undefined,
            maxBackups: 10,
            lastAutoBackupDate: null,

            setSchedule: (schedule) => set({ schedule }),
            setTime: (time) => set({ time }),
            setBackupDir: (backupDir) => set({ backupDir }),
            setMaxBackups: (maxBackups) => set({ maxBackups: Math.max(1, maxBackups) }),
            updateSettings: (settings) => set(settings),
            setLastAutoBackupDate: (lastAutoBackupDate) => set({ lastAutoBackupDate }),
        }),
        {
            name: "backups",
            partialize: (state) => ({
                schedule: state.schedule,
                time: state.time,
                backupDir: state.backupDir,
                maxBackups: state.maxBackups,
                lastAutoBackupDate: state.lastAutoBackupDate,
            }),
            storage: createJSONStorage(() => tauriStorage),
        },
    ),
);
