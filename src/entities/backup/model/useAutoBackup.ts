import { useEffect } from "react";
import { useCreateBackup } from "./useCreateBackup";
import { Schedule } from "./types";
import { useBackupSettingsStore } from "./useBackupSettingsStore";

const toDateKey = (date: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const toTimeMinutes = (hhmm: string) => {
    const [hours, minutes] = hhmm.split(":").map(Number);
    return (hours || 0) * 60 + (minutes || 0);
};

export const useAutoBackup = () => {
    const schedule = useBackupSettingsStore((s) => s.schedule);
    const time = useBackupSettingsStore((s) => s.time);
    const lastAutoBackupDate = useBackupSettingsStore((s) => s.lastAutoBackupDate);
    const setLastAutoBackupDate = useBackupSettingsStore((s) => s.setLastAutoBackupDate);

    const { mutate: createBackup, isPending } = useCreateBackup();

    useEffect(() => {
        if (schedule === Schedule.Off) return;

        const checkAndRunBackup = () => {
            if (isPending) return;

            const now = new Date();
            const todayKey = toDateKey(now);

            const currentMinutes = now.getHours() * 60 + now.getMinutes();
            const targetMinutes = toTimeMinutes(time);
            if (currentMinutes < targetMinutes) return;

            if (schedule === Schedule.Daily) {
                if (lastAutoBackupDate === todayKey) return;
            }

            if (schedule === Schedule.Weekly && lastAutoBackupDate) {
                const lastDate = new Date(lastAutoBackupDate);
                const diffDays = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
                if (diffDays < 7) return;
            }

            setLastAutoBackupDate(todayKey);
            createBackup("auto");
        };

        checkAndRunBackup();
        const intervalId = setInterval(checkAndRunBackup, 30_000);

        return () => clearInterval(intervalId);
    }, [schedule, time, lastAutoBackupDate, isPending, createBackup, setLastAutoBackupDate]);
};
