import { useMutation } from "@tanstack/react-query";
import { appConfigDir, join } from "@tauri-apps/api/path";
import { closeDb, DB_FILE_NAME, getDb } from "@/shared/api/db";
import { queryClient } from "@/shared/api";
import { invoke } from "@tauri-apps/api/core";

export const useRestoreBackup = () => {
    return useMutation({
        mutationFn: async (backupFilePath: string) => {
            const configDir = await appConfigDir();
            const targetDbPath = await join(configDir, DB_FILE_NAME);

            await closeDb();

            try {
                await invoke("restore_backup_file", {
                    backupFilePath,
                    targetDbPath,
                });
            } finally {
                await getDb();
            }
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries();
        },
    });
};
