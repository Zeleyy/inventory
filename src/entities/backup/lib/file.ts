import { appDataDir, join } from "@tauri-apps/api/path";

export const resolveBackupDir = async (customDir?: string): Promise<string> => {
    if (customDir && customDir.trim()) return customDir;
    const baseDir = await appDataDir();
    return join(baseDir, "backups");
};
