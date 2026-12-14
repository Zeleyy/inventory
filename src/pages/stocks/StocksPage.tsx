import styles from "./StocksPage.module.scss";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Flex, Input, Select, SpinnerLoader } from "@/shared/ui";
import { useWarehouses } from "@/entities/warehouse";
import { useStocks } from "@/entities/stock";

export const StocksPage = () => {
    const [search, setSearch] = useState("");
    const [warehouseId, setWarehouseId] = useState<number | null>(null);
    const [onlyZero, setOnlyZero] = useState(false);

    const { data: warehouses = [] } = useWarehouses();
    const { data: stocks = [], isLoading } = useStocks();

    const filteredStocks = useMemo(() => {
        const query = search.trim().toLowerCase();
        return stocks.filter((item) => {
            const matchesSearch =
                item.product_name.toLowerCase().includes(query) ||
                item.sku.toLowerCase().includes(query);
            const matchesWarehouse = warehouseId === null || item.warehouse_id === warehouseId;
            const matchesZero = !onlyZero || item.quantity === 0;

            return matchesSearch && matchesWarehouse && matchesZero;
        });
    }, [stocks, search, warehouseId, onlyZero]);

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Остатки на складах</h1>
            </Flex>

            <Flex align="center" wrap="wrap" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по названию или артикулу..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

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

                <label className={styles.checkbox}>
                    <input
                        type="checkbox"
                        checked={onlyZero}
                        onChange={(e) => setOnlyZero(e.target.checked)}
                    />
                    Только нулевые остатки
                </label>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                {isLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Артикул</th>
                                <th>Товар</th>
                                <th>Категория</th>
                                <th>Склад</th>
                                <th>Остаток</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStocks.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className={styles.muted}>
                                        Позиции не найдены
                                    </td>
                                </tr>
                            ) : (
                                filteredStocks.map((item) => {
                                    const isLow =
                                        item.quantity > 0 && item.quantity < item.min_stock;
                                    const isZero = item.quantity === 0;

                                    return (
                                        <tr key={`${item.product_id}-${item.warehouse_id}`}>
                                            <td className={styles.muted}>{item.sku}</td>
                                            <td>
                                                <Link
                                                    to={`/product/${item.product_id}`}
                                                    className="link"
                                                >
                                                    {item.product_name}
                                                </Link>
                                            </td>
                                            <td>{item.category_name || "—"}</td>
                                            <td>{item.warehouse_name}</td>
                                            <td>
                                                <span
                                                    className={styles.quantity}
                                                    data-status={
                                                        isZero ? "zero" : isLow ? "low" : "ok"
                                                    }
                                                >
                                                    {item.quantity} {item.unit}.
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                )}
            </Flex>
        </Flex>
    );
};
