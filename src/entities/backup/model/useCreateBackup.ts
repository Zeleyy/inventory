import { useMutation } from "@tanstack/react-query";
import { useBackupSettingsStore } from "./useBackupSettingsStore";
import { resolveBackupDir } from "../lib";
import { getDb, queryClient } from "@/shared/api";
import { backupKeys } from "../api";
import type { BackupType } from "./types";
import { invoke } from "@tauri-apps/api/core";

const formatTimestamp = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
};

interface BackupFileResult {
    fileName: string;
    filePath: string;
}

export const useCreateBackup = () => {
    const backupDir = useBackupSettingsStore((s) => s.backupDir);
    const maxBackups = useBackupSettingsStore((s) => s.maxBackups);

    return useMutation({
        mutationFn: async (type: BackupType = "manual") => {
            const dir = await resolveBackupDir(backupDir);
            const rawFileName = `backup_${type}_${formatTimestamp(new Date())}.db`;

            const { fileName, filePath } = await invoke<BackupFileResult>("prepare_backup_path", {
                dirPath: dir,
                fileName: rawFileName,
            });

            const escapedPath = filePath.replace(/'/g, "''");
            const db = await getDb();
            await db.execute(`VACUUM INTO '${escapedPath}'`);

            await invoke("cleanup_old_backups", {
                dirPath: dir,
                maxBackups,
            });

            return { fileName, filePath, type };
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: backupKeys.all });
        },
    });
};
