import { useState } from "react";
import { Button, Flex, Select } from "@/shared/ui";
import styles from "./BackupsPage.module.scss";

type BackupSchedule = "off" | "daily" | "weekly";

const MOCK_BACKUPS = [
    { id: 1, date: "13.12.2026 12:00", size: "2.4 МБ", type: "Авто", file: "backup_2026_12_13.db" },
    {
        id: 2,
        date: "12.12.2026 18:30",
        size: "2.3 МБ",
        type: "Ручной",
        file: "backup_2026_12_12.db",
    },
    { id: 3, date: "06.12.2026 12:00", size: "1.9 МБ", type: "Авто", file: "backup_2026_12_06.db" },
];

export const BackupsPage = () => {
    const [schedule, setSchedule] = useState<BackupSchedule>("daily");

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Резервное копирование</h1>
                <Button>Создать бэкап сейчас</Button>
            </Flex>

            <Flex
                justify="space-between"
                align="center"
                wrap="wrap"
                gap="md"
                className={styles.card}
            >
                <Flex direction="column" gap="xs">
                    <h3>Автоматическое копирование</h3>
                    <span className={styles.muted}>
                        Бэкапы сохраняются локально в папку приложения
                    </span>
                </Flex>

                <Flex align="center" gap="sm">
                    <Select
                        value={schedule}
                        onChange={(val) => setSchedule(val as BackupSchedule)}
                        options={[
                            { value: "off", label: "Отключено" },
                            { value: "daily", label: "Раз в день" },
                            { value: "weekly", label: "Раз в неделю" },
                        ]}
                    />
                    <Button variant="secondary">Сохранить</Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>История резервных копий</h3>
                <table className={styles.table}>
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
                        {MOCK_BACKUPS.map((backup) => (
                            <tr key={backup.id}>
                                <td>{backup.date}</td>
                                <td>{backup.file}</td>
                                <td>{backup.type}</td>
                                <td>{backup.size}</td>
                                <td>
                                    <Button variant="secondary">Восстановить</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
