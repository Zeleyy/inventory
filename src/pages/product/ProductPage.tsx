import { Link, useLoaderData } from "react-router";
import { Button, Flex, SpinnerLoader } from "@/shared/ui";
import { useModalStore } from "@/shared/lib/stores";
import { useProduct, useProductStocks, useProductPriceHistory } from "@/entities/product";
import { useMovements } from "@/entities/movement";
import styles from "./ProductPage.module.scss";

const OPERATION_LABELS: Record<string, string> = {
    receipt: "Приход",
    issue: "Расход",
    transfer: "Перемещение",
    writeoff: "Списание",
    inventory: "Инвентаризация",
};

export const ProductPage = () => {
    const { productId } = useLoaderData<{ productId: number }>();
    const openModal = useModalStore((s) => s.openModal);

    const { data: product, isLoading } = useProduct(productId);
    const { data: stocks = [] } = useProductStocks(productId);
    const { data: priceHistory = [] } = useProductPriceHistory(productId);
    const { data: movements = [] } = useMovements({ productId });

    if (isLoading) {
        return <SpinnerLoader />;
    }

    if (!product) {
        return (
            <Flex direction="column" gap="md">
                <Link to="/products" className={styles.muted}>
                    ← Назад к списку товаров
                </Link>
                <p>Товар не найден</p>
            </Flex>
        );
    }

    const totalStock = stocks.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <Flex direction="column" gap="xs">
                    <Link to="/products" className={styles.muted}>
                        ← Назад к списку товаров
                    </Link>
                    <h1>
                        {product.product_name} <span className={styles.muted}>({product.sku})</span>
                    </h1>
                </Flex>

                <Flex wrap="wrap" gap="sm">
                    <Button
                        as={Link}
                        variant="secondary"
                        to={`/procurement?productId=${product.product_id}`}
                    >
                        Прогноз и закупка
                    </Button>
                    <Button
                        onClick={() =>
                            openModal("updateProduct", { productId: product.product_id })
                        }
                    >
                        Редактировать
                    </Button>
                </Flex>
            </Flex>

            <div className={styles.grid}>
                <Flex direction="column" gap="sm" className={styles.card}>
                    <h3>Характеристики</h3>
                    <Flex justify="space-between">
                        <span className={styles.muted}>Категория</span>
                        <span>{product.category_name || "—"}</span>
                    </Flex>
                    <Flex justify="space-between">
                        <span className={styles.muted}>Поставщик</span>
                        <span>{product.company_name || "—"}</span>
                    </Flex>
                    <Flex justify="space-between">
                        <span className={styles.muted}>Цена закупа</span>
                        <span>{product.purchase_price} ₽</span>
                    </Flex>
                    <Flex justify="space-between">
                        <span className={styles.muted}>Цена продажи</span>
                        <span>{product.sale_price} ₽</span>
                    </Flex>
                    <Flex justify="space-between">
                        <span className={styles.muted}>Мин. партия заказа</span>
                        <span>
                            {product.min_order_qty} {product.unit}.
                        </span>
                    </Flex>
                </Flex>

                <Flex direction="column" gap="md" className={styles.card}>
                    <Flex justify="space-between" align="baseline">
                        <h3>Остатки по складам</h3>
                        <span>
                            Всего: {totalStock} {product.unit}.
                        </span>
                    </Flex>

                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Склад</th>
                                <th>Количество</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stocks.map((stock) => (
                                <tr key={stock.warehouse_id}>
                                    <td>{stock.warehouse_name}</td>
                                    <td>
                                        {stock.quantity} {product.unit}.
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Flex>
            </div>

            <Flex direction="column" gap="md" className={styles.card}>
                <Flex justify="space-between" align="center">
                    <h3>История движений</h3>
                    <Link to="/movements" className={styles.muted}>
                        Все операции →
                    </Link>
                </Flex>

                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Операция</th>
                            <th>Склад</th>
                            <th>Количество</th>
                            <th>Документ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {movements.length === 0 ? (
                            <tr>
                                <td colSpan={5} className={styles.muted}>
                                    Операций по товару пока нет
                                </td>
                            </tr>
                        ) : (
                            movements.slice(0, 10).map((move) => {
                                const sign =
                                    move.operation_type === "receipt"
                                        ? "+"
                                        : move.operation_type === "issue" ||
                                            move.operation_type === "writeoff"
                                          ? "-"
                                          : "";
                                return (
                                    <tr key={move.stock_movement_id}>
                                        <td className={styles.muted}>
                                            {new Date(move.movement_date).toLocaleString("ru-RU", {
                                                dateStyle: "short",
                                                timeStyle: "short",
                                            })}
                                        </td>
                                        <td>
                                            {OPERATION_LABELS[move.operation_type] ??
                                                move.operation_type}
                                        </td>
                                        <td>{move.warehouse_name}</td>
                                        <td>
                                            {sign}
                                            {move.quantity} {product.unit}.
                                        </td>
                                        <td>{move.document_number || "—"}</td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>История цен</h3>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Старая цена</th>
                            <th>Новая цена</th>
                            <th>Пользователь</th>
                        </tr>
                    </thead>
                    <tbody>
                        {priceHistory.length === 0 ? (
                            <tr>
                                <td colSpan={4} className={styles.muted}>
                                    Цена продажи не менялась
                                </td>
                            </tr>
                        ) : (
                            priceHistory.map((item) => (
                                <tr key={item.log_id}>
                                    <td className={styles.muted}>
                                        {new Date(item.timestamp).toLocaleDateString("ru-RU")}
                                    </td>
                                    <td>{item.old_sale_price} ₽</td>
                                    <td>{item.new_sale_price} ₽</td>
                                    <td>{item.user_id || "Система"}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
