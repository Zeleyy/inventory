import { useAuditLog } from "@/entities/log";
import type { ModalComponentProps } from "@/shared/lib/stores";
import { Button, Flex, Modal, SpinnerLoader } from "@/shared/ui";

export const LogDetailsModal = ({ logId, onClose }: ModalComponentProps<"logDetails">) => {
    const { data: log, isLoading } = useAuditLog(logId);

    const preStyle: React.CSSProperties = {
        margin: 0,
        padding: "10px",
        borderRadius: "var(--radius-sm, 6px)",
        background: "var(--bg-subtle, rgba(0, 0, 0, 0.05))",
        fontSize: "0.8125rem",
        overflowX: "auto",
        maxHeight: "260px",
    };

    return (
        <Modal
            open
            onOpenChange={(open) => !open && onClose()}
            title={`Запись журнала #${logId}`}
            actions={
                <Flex justify="flex-end">
                    <Button variant="secondary" onClick={onClose}>
                        Закрыть
                    </Button>
                </Flex>
            }
            maxWidth={800}
        >
            {isLoading ? (
                <SpinnerLoader />
            ) : !log ? (
                <div>Запись не найдена</div>
            ) : (
                <Flex direction="column" gap="md">
                    <Flex direction="column" gap="xs" style={{ fontSize: "0.875rem" }}>
                        <Flex justify="space-between">
                            <span style={{ opacity: 0.7 }}>Время (UTC):</span>
                            <span>{new Date(log.timestamp).toISOString()}</span>
                        </Flex>
                        <Flex justify="space-between">
                            <span style={{ opacity: 0.7 }}>Событие / Действие:</span>
                            <span>
                                {log.event_type} ({log.action ?? "—"})
                            </span>
                        </Flex>
                        <Flex justify="space-between">
                            <span style={{ opacity: 0.7 }}>Сущность:</span>
                            <span>
                                {log.entity_type ?? "—"} {log.entity_id ? `#${log.entity_id}` : ""}
                            </span>
                        </Flex>
                        <Flex justify="space-between">
                            <span style={{ opacity: 0.7 }}>Пользователь:</span>
                            <span>{log.user_id ?? "system"}</span>
                        </Flex>
                        <Flex justify="space-between">
                            <span style={{ opacity: 0.7 }}>IP / Рабочее место:</span>
                            <span>
                                {log.user_ip ?? "—"} / {log.workstation_id ?? "—"}
                            </span>
                        </Flex>
                    </Flex>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "12px",
                        }}
                    >
                        <Flex direction="column" gap="xs">
                            <span style={{ fontSize: "0.8125rem", opacity: 0.7 }}>
                                До изменения (old_values)
                            </span>
                            <pre style={preStyle}>
                                {log.old_values ? JSON.stringify(log.old_values, null, 2) : "—"}
                            </pre>
                        </Flex>

                        <Flex direction="column" gap="xs">
                            <span style={{ fontSize: "0.8125rem", opacity: 0.7 }}>
                                После изменения (new_values)
                            </span>
                            <pre style={preStyle}>
                                {log.new_values ? JSON.stringify(log.new_values, null, 2) : "—"}
                            </pre>
                        </Flex>
                    </div>

                    {log.additional_info && (
                        <Flex direction="column" gap="xs">
                            <span style={{ fontSize: "0.8125rem", opacity: 0.7 }}>
                                Дополнительно (additional_info)
                            </span>
                            <pre style={preStyle}>
                                {JSON.stringify(log.additional_info, null, 2)}
                            </pre>
                        </Flex>
                    )}
                </Flex>
            )}
        </Modal>
    );
};
