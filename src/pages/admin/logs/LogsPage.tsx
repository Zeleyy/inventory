import styles from "./LogsPage.module.scss";
import { useState } from "react";
import { Button, Flex, Input, Select, SpinnerLoader } from "@/shared/ui";
import { useAuditLogs, useAuditLogFilterOptions, exportAuditLogs } from "@/entities/log";
import { useModalStore } from "@/shared/lib/stores";

export const LogsPage = () => {
    const [search, setSearch] = useState("");
    const [userId, setUserId] = useState("");
    const [eventType, setEventType] = useState("all");
    const [entityType, setEntityType] = useState("all");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const openModal = useModalStore((s) => s.openModal);

    const { data: logs = [], isLoading } = useAuditLogs({
        search,
        userId,
        eventType,
        entityType,
        dateFrom,
        dateTo,
    });

    const { data: filterOptions } = useAuditLogFilterOptions();

    const handleResetFilters = () => {
        setSearch("");
        setUserId("");
        setEventType("all");
        setEntityType("all");
        setDateFrom("");
        setDateTo("");
    };

    const formatUtc = (ms: number) => new Date(ms).toISOString();

    const [isExporting, setIsExporting] = useState(false);

    const handleExport = async () => {
        setIsExporting(true);
        try {
            await exportAuditLogs(logs);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Журнал аудита</h1>
                <Flex gap="sm">
                    <Button
                        variant="secondary"
                        onClick={() => void handleExport()}
                        disabled={isExporting || logs.length === 0}
                    >
                        {isExporting ? "Экспорт..." : "Экспорт (JSON / CSV)"}
                    </Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <Flex align="center" wrap="wrap" gap="md">
                    <Input
                        placeholder="Поиск по всем полям и JSON..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <Input
                        placeholder="ID пользователя (напр. 154)"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                    />

                    <Select
                        value={eventType}
                        onChange={(val) => setEventType(String(val))}
                        options={[
                            { value: "all", label: "Все события" },
                            ...(filterOptions?.eventTypes ?? []).map((ev) => ({
                                value: ev,
                                label: ev,
                            })),
                        ]}
                    />

                    <Select
                        value={entityType}
                        onChange={(val) => setEntityType(String(val))}
                        options={[
                            { value: "all", label: "Все сущности" },
                            ...(filterOptions?.entityTypes ?? []).map((ent) => ({
                                value: ent,
                                label: ent,
                            })),
                        ]}
                    />

                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                    />

                    <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />

                    <Button variant="secondary" onClick={handleResetFilters}>
                        Сбросить
                    </Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                {isLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Время (UTC)</th>
                                <th>Событие</th>
                                <th>Действие</th>
                                <th>Пользователь</th>
                                <th>Сущность</th>
                                <th>IP / Рабочее место</th>
                                <th>Детали</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className={styles.muted}>
                                        Записи не найдены
                                    </td>
                                </tr>
                            ) : (
                                logs.map((log) => (
                                    <tr key={log.log_id}>
                                        <td className={styles.muted}>{formatUtc(log.timestamp)}</td>
                                        <td>{log.event_type}</td>
                                        <td>{log.action ?? "—"}</td>
                                        <td>{log.user_id ?? "system"}</td>
                                        <td>
                                            {log.entity_type ?? "—"}{" "}
                                            {log.entity_id ? `#${log.entity_id}` : ""}
                                        </td>
                                        <td className={styles.muted}>
                                            {log.user_ip ?? "—"} / {log.workstation_id ?? "—"}
                                        </td>
                                        <td>
                                            <Button
                                                variant="secondary"
                                                onClick={() =>
                                                    openModal("logDetails", {
                                                        logId: log.log_id,
                                                    })
                                                }
                                            >
                                                Открыть
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </Flex>
        </Flex>
    );
};
