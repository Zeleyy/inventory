import { useQuery } from "@tanstack/react-query";
import { backupKeys } from "../api";
import { useBackupSettingsStore } from "./useBackupSettingsStore";
import type { Backup } from "./types";
import { resolveBackupDir } from "../lib";
import { invoke } from "@tauri-apps/api/core";

export const useBackups = () => {
    const backupDir = useBackupSettingsStore((s) => s.backupDir);

    return useQuery({
        queryKey: backupKeys.list(backupDir),
        queryFn: async (): Promise<Backup[]> => {
            const dir = await resolveBackupDir(backupDir);
            return await invoke<Backup[]>("get_backups", { dirPath: dir });
        },
    });
};
