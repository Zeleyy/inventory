import { useMutation } from "@tanstack/react-query";
import { useBackupSettingsStore } from "./useBackupSettingsStore";
import { resolveBackupDir } from "../lib";
import { getDb, queryClient } from "@/shared/api";
import { backupKeys } from "../api";
import { join } from "@tauri-apps/api/path";
import { exists, mkdir, readDir, remove, stat } from "@tauri-apps/plugin-fs";
import type { BackupType } from "./types";

const formatTimestamp = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
};

const cleanupOldBackups = async (dir: string, maxBackups: number) => {
    const entries = await readDir(dir);
    const dbFiles = entries.filter((entry) => entry.isFile && entry.name.endsWith(".db"));

    if (dbFiles.length <= maxBackups) return;

    const filesWithTime = await Promise.all(
        dbFiles.map(async (entry) => {
            const filePath = await join(dir, entry.name);
            const fileStat = await stat(filePath);
            const time = (fileStat.birthtime ?? fileStat.mtime ?? new Date()).getTime();
            return { filePath, time };
        }),
    );

    filesWithTime.sort((a, b) => b.time - a.time);
    const toDelete = filesWithTime.slice(maxBackups);

    await Promise.all(toDelete.map((file) => remove(file.filePath)));
};

export const useCreateBackup = () => {
    const backupDir = useBackupSettingsStore((s) => s.backupDir);
    const maxBackups = useBackupSettingsStore((s) => s.maxBackups);

    return useMutation({
        mutationFn: async (type: BackupType = "manual") => {
            const dir = await resolveBackupDir(backupDir);

            if (!(await exists(dir))) {
                await mkdir(dir, { recursive: true });
            }

            const fileName = `backup_${type}_${formatTimestamp(new Date())}.db`;
            const filePath = await join(dir, fileName);

            const escapedPath = filePath.replace(/'/g, "''");

            const db = await getDb();
            await db.execute(`VACUUM INTO '${escapedPath}'`);

            await cleanupOldBackups(dir, maxBackups);

            return { fileName, filePath, type };
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: backupKeys.all });
        },
    });
};
