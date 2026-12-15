import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Button, Flex, Input, Select } from "@/shared/ui";
import {
    Schedule,
    useBackups,
    useBackupSettingsStore,
    useCreateBackup,
    useRestoreBackup,
} from "@/entities/backup";
import { confirm } from "@/shared/lib/stores";
import { formatBytes } from "@/shared/lib/format";

const formatDate = (timestamp: number) =>
    new Date(timestamp).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

export const BackupsPage = () => {
    const storedSchedule = useBackupSettingsStore((s) => s.schedule);
    const storedTime = useBackupSettingsStore((s) => s.time);
    const storedBackupDir = useBackupSettingsStore((s) => s.backupDir);
    const storedMaxBackups = useBackupSettingsStore((s) => s.maxBackups);
    const updateSettings = useBackupSettingsStore((s) => s.updateSettings);

    const [schedule, setSchedule] = useState<Schedule>(storedSchedule);
    const [time, setTime] = useState(storedTime);
    const [backupDir, setBackupDir] = useState(storedBackupDir);
    const [maxBackups, setMaxBackups] = useState(storedMaxBackups);

    const { data: backups = [], isLoading } = useBackups();
    const createBackup = useCreateBackup();
    const { mutate: restoreBackup, isPending: restorePending } = useRestoreBackup();

    const handlePickDir = async () => {
        const selected = await open({
            directory: true,
            multiple: false,
            title: "Выберите папку для резервных копий",
        });

        if (typeof selected === "string") {
            setBackupDir(selected);
        }
    };

    const handleSaveSettings = () => {
        updateSettings({
            schedule,
            time,
            backupDir,
            maxBackups: Math.max(1, maxBackups),
        });
    };

    const handleRestore = async (filePath: string) => {
        const ok = await confirm({
            title: "Восстановить из резервной копии?",
            description:
                "Текущие данные будут заменены содержимым выбранного бэкапа. Это действие нельзя отменить.",
            confirmLabel: "Восстановить",
            cancelLabel: "Отмена",
            variant: "danger",
        });
        if (!ok) return;
        restoreBackup(filePath);
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Резервное копирование</h1>
                <Button
                    onClick={() => createBackup.mutate("manual")}
                    disabled={createBackup.isPending}
                >
                    {createBackup.isPending ? "Создание..." : "Создать бэкап сейчас"}
                </Button>
            </Flex>

            <Flex direction="column" gap="md" className="card">
                <Flex direction="column" wrap="wrap" gap="md">
                    <Flex direction="column" gap="xs">
                        <h3>Настройки копирования</h3>
                        <span className="muted">
                            Папка: {backupDir || "Папка приложения по умолчанию"}
                        </span>
                    </Flex>

                    <Flex align="center" wrap="wrap" gap="sm">
                        <Select<Schedule>
                            value={schedule}
                            onChange={(val) => setSchedule(val)}
                            options={[
                                { value: Schedule.Off, label: "Отключено" },
                                { value: Schedule.Daily, label: "Раз в день" },
                                { value: Schedule.Weekly, label: "Раз в неделю" },
                            ]}
                        />

                        {schedule !== Schedule.Off && (
                            <Input
                                type="time"
                                value={time}
                                onChange={(e) => setTime(e.target.value)}
                            />
                        )}

                        <Input
                            type="number"
                            min={1}
                            max={100}
                            value={maxBackups}
                            onChange={(e) => setMaxBackups(Number(e.target.value) || 1)}
                            title="Максимум хранимых копий"
                        />

                        <Button variant="secondary" onClick={() => void handlePickDir()}>
                            Папка...
                        </Button>

                        <Button variant="secondary" onClick={handleSaveSettings}>
                            Сохранить
                        </Button>
                    </Flex>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className="card">
                <h3>История резервных копий</h3>

                {isLoading ? (
                    <span className="muted">Загрузка списка копий...</span>
                ) : backups.length === 0 ? (
                    <span className="muted">Резервных копий пока нет</span>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Дата создания</th>
                                <th>Файл</th>
                                <th>Тип</th>
                                <th>Размер</th>
                                <th>Действие</th>
                            </tr>
                        </thead>
                        <tbody>
                            {backups.map((backup) => (
                                <tr key={backup.filePath}>
                                    <td>{formatDate(backup.createdAt)}</td>
                                    <td>{backup.fileName}</td>
                                    <td>{backup.type === "auto" ? "Авто" : "Ручной"}</td>
                                    <td>{formatBytes(backup.size)}</td>
                                    <td>
                                        <Button
                                            variant="secondary"
                                            onClick={() => void handleRestore(backup.filePath)}
                                            disabled={restorePending}
                                        >
                                            {restorePending ? "Восстановление..." : "Восстановить"}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </Flex>
        </Flex>
    );
};
