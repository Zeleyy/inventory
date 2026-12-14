import { saveDataWithDialog } from "@/shared/lib/utils";

export interface ExportableAuditLog {
    log_id: number;
    timestamp: number;
    event_type: string;
    user_id: string | null;
    user_ip: string | null;
    workstation_id: string | null;
    entity_type: string | null;
    entity_id: string | null;
    action: string | null;
    old_values: unknown;
    new_values: unknown;
    additional_info: unknown;
}

const serializeJsonField = (val: unknown): string => {
    if (val == null) return "";
    return typeof val === "string" ? val : JSON.stringify(val);
};

export const exportAuditLogs = async (logs: ExportableAuditLog[]) => {
    const rows = logs.map((log) => ({
        log_id: log.log_id,
        timestamp_utc: new Date(log.timestamp).toISOString(),
        event_type: log.event_type,
        action: log.action ?? "",
        user_id: log.user_id ?? "system",
        entity_type: log.entity_type ?? "",
        entity_id: log.entity_id ?? "",
        user_ip: log.user_ip ?? "",
        workstation_id: log.workstation_id ?? "",
        old_values: serializeJsonField(log.old_values),
        new_values: serializeJsonField(log.new_values),
        additional_info: serializeJsonField(log.additional_info),
    }));

    return saveDataWithDialog({
        defaultName: `audit-logs-${new Date().toISOString().slice(0, 10)}`,
        rows,
        jsonPayload: {
            exported_at: new Date().toISOString(),
            total: logs.length,
            items: logs.map((log) => ({
                ...log,
                timestamp_utc: new Date(log.timestamp).toISOString(),
            })),
        },
        csvHeaders: {
            log_id: "ID",
            timestamp_utc: "Время (UTC)",
            event_type: "Событие",
            action: "Действие",
            user_id: "Пользователь",
            entity_type: "Тип сущности",
            entity_id: "ID сущности",
            user_ip: "IP адрес",
            workstation_id: "Рабочее место",
            old_values: "До изменения",
            new_values: "После изменения",
            additional_info: "Дополнительно",
        },
    });
};
