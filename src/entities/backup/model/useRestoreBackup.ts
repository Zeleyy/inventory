import { useMutation } from "@tanstack/react-query";
import { appConfigDir, join } from "@tauri-apps/api/path";
import { copyFile, exists, remove } from "@tauri-apps/plugin-fs";
import { closeDb, DB_FILE_NAME, getDb } from "@/shared/api/db";
import { queryClient } from "@/shared/api";

export const useRestoreBackup = () => {
    return useMutation({
        mutationFn: async (backupFilePath: string) => {
            if (!(await exists(backupFilePath))) {
                throw new Error("Файл резервной копии не найден");
            }

            const configDir = await appConfigDir();
            const targetDbPath = await join(configDir, DB_FILE_NAME);
            const walPath = `${targetDbPath}-wal`;
            const shmPath = `${targetDbPath}-shm`;

            await closeDb();

            if (await exists(walPath)) {
                await remove(walPath);
            }
            if (await exists(shmPath)) {
                await remove(shmPath);
            }

            await copyFile(backupFilePath, targetDbPath);

            await getDb();
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries();
        },
    });
};
