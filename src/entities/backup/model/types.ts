export const Schedule = {
    Off: "off",
    Daily: "daily",
    Weekly: "weekly",
} as const;
export type Schedule = (typeof Schedule)[keyof typeof Schedule];

export type BackupType = "auto" | "manual";

export interface Backup {
    fileName: string;
    filePath: string;
    size: number;
    createdAt: number;
    type: BackupType;
}
