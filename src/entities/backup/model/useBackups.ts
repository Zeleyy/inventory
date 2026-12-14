import { useQuery } from "@tanstack/react-query";
import { backupKeys } from "../api";
import { useBackupSettingsStore } from "./useBackupSettingsStore";
import type { Backup } from "./types";
import { exists, mkdir, readDir, stat } from "@tauri-apps/plugin-fs";
import { join } from "@tauri-apps/api/path";
import { resolveBackupDir } from "../lib";

export const useBackups = () => {
    const backupDir = useBackupSettingsStore((s) => s.backupDir);

    return useQuery({
        queryKey: backupKeys.list(backupDir),
        queryFn: async (): Promise<Backup[]> => {
            const dir = await resolveBackupDir(backupDir);

            if (!(await exists(dir))) {
                await mkdir(dir, { recursive: true });
                return [];
            }

            const entries = await readDir(dir);
            const dbFiles = entries.filter((entry) => entry.isFile && entry.name.endsWith(".db"));

            const backups = await Promise.all(
                dbFiles.map(async (entry) => {
                    const filePath = await join(dir, entry.name);
                    const fileStat = await stat(filePath);
                    const date = fileStat.birthtime ?? fileStat.mtime ?? new Date();

                    return {
                        fileName: entry.name,
                        filePath,
                        size: fileStat.size,
                        createdAt: date.getTime(),
                        type: entry.name.includes("_auto_") ? "auto" : "manual",
                    } satisfies Backup;
                }),
            );

            return backups.sort((a, b) => b.createdAt - a.createdAt);
        },
    });
};
