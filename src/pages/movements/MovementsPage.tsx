import styles from "./MovementsPage.module.scss";
import { useState } from "react";
import { Link } from "react-router";
import { Flex, Button, InputLabel, Select } from "@/shared/ui";
import { exportWeeklyMovements } from "@/features/movement";
import { MovementType, useMovements } from "@/entities/movement";
import { useWarehouses } from "@/entities/warehouse";
import { useModalStore } from "@/shared/lib/stores";

const TYPE_LABELS: Record<MovementType, string> = {
    [MovementType.Receipt]: "Приёмка",
    [MovementType.Issue]: "Расход",
    [MovementType.Transfer]: "Перемещение",
    [MovementType.Writeoff]: "Списание",
    [MovementType.Inventory]: "Инвентаризация",
};

const formatMovementDate = (isoDate: string) => {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;

    return date.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export const MovementsPage = () => {
    const openModal = useModalStore((s) => s.openModal);

    const [search, setSearch] = useState("");
    const [warehouseId, setWarehouseId] = useState<number | null>(null);
    const [operation, setOperation] = useState<MovementType | null>(null);
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    const { data: warehouses = [] } = useWarehouses();

    const { data: movements = [], isLoading } = useMovements({
        search: search.trim(),
        dateFrom,
        dateTo,
        operation,
        warehouseId,
    });

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" gap="md" wrap="wrap">
                <h1>Движение товаров</h1>
                <Flex gap="sm">
                    <Button variant="secondary" onClick={() => void exportWeeklyMovements()}>
                        Экспорт за неделю (JSON / CSV)
                    </Button>
                    <Button onClick={() => openModal("createMovement", {})}>
                        + Новая операция
                    </Button>
                </Flex>
            </Flex>

            <Flex justify="space-between" align="flex-end" gap="md" wrap="wrap">
                <Flex gap="md" wrap="wrap">
                    <InputLabel
                        label="Поиск"
                        placeholder="Товар или SKU..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <Flex gap="xs" align="flex-end">
                        <InputLabel
                            label="Дата с"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                        <InputLabel
                            label="Дата по"
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </Flex>

                    <Select
                        value={warehouseId}
                        options={[
                            { label: "Все склады", value: null },
                            ...warehouses.map((w) => ({
                                label: w.warehouse_name,
                                value: w.warehouse_id,
                            })),
                        ]}
                        onChange={(value) => setWarehouseId(value)}
                    />

                    <Select
                        value={operation}
                        options={[
                            { label: "Все", value: null },
                            {
                                label: TYPE_LABELS[MovementType.Receipt],
                                value: MovementType.Receipt,
                            },
                            { label: TYPE_LABELS[MovementType.Issue], value: MovementType.Issue },
                            {
                                label: TYPE_LABELS[MovementType.Transfer],
                                value: MovementType.Transfer,
                            },
                            {
                                label: TYPE_LABELS[MovementType.Writeoff],
                                value: MovementType.Writeoff,
                            },
                            {
                                label: TYPE_LABELS[MovementType.Inventory],
                                value: MovementType.Inventory,
                            },
                        ]}
                        onChange={(value) => setOperation(value)}
                    />
                </Flex>

                <Button
                    onClick={() => {
                        setSearch("");
                        setWarehouseId(null);
                        setOperation(null);
                        setDateFrom("");
                        setDateTo("");
                    }}
                >
                    Сбросить
                </Button>
            </Flex>

            <div className={styles.tableWrapper} data-scrollbar>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Дата и время</th>
                            <th>Тип операции</th>
                            <th>Товар</th>
                            <th>Склад</th>
                            <th>Количество</th>
                            <th>Документ-основание</th>
                            <th>Контрагент / Причина</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={7}>Загрузка...</td>
                            </tr>
                        ) : movements.length === 0 ? (
                            <tr>
                                <td colSpan={7}>Операции не найдены</td>
                            </tr>
                        ) : (
                            movements.map((item) => {
                                const isReceipt = item.operation_type === MovementType.Receipt;
                                const isExpense =
                                    item.operation_type === MovementType.Issue ||
                                    item.operation_type === MovementType.Writeoff;
                                const signType = isReceipt
                                    ? "positive"
                                    : isExpense
                                      ? "negative"
                                      : "neutral";

                                const formattedQty = isReceipt
                                    ? `+${item.quantity}`
                                    : isExpense
                                      ? `-${item.quantity}`
                                      : `${item.quantity}`;

                                return (
                                    <tr key={item.stock_movement_id}>
                                        <td>{formatMovementDate(item.movement_date)}</td>
                                        <td>
                                            <span
                                                className={styles.badge}
                                                data-type={item.operation_type}
                                            >
                                                {TYPE_LABELS[item.operation_type]}
                                            </span>
                                        </td>
                                        <td>
                                            <Link
                                                to={`/product/${item.product_id}`}
                                                className={"link"}
                                            >
                                                <strong>{item.sku}</strong> — {item.product_name}
                                            </Link>
                                        </td>
                                        <td>{item.warehouse_name}</td>
                                        <td className={styles.qty} data-sign={signType}>
                                            {formattedQty}
                                        </td>
                                        <td>
                                            {item.document_id && item.document_number ? (
                                                <Link
                                                    to={`/document/${item.document_id}`}
                                                    className={styles.link}
                                                >
                                                    {item.document_number}
                                                </Link>
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td>{item.supplier_name || item.reason || "—"}</td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </Flex>
    );
};
