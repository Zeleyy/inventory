import styles from "./DocumentPage.module.scss";
import { Link, useParams } from "react-router";
import { Button, Flex } from "@/shared/ui";

const MOCK_DOCUMENT = {
    id: 1,
    number: "ЗП-0015",
    type: "Заказ поставщику",
    date: "13.12.2026",
    dueDate: "20.12.2026",
    counterparty: "ООО «ТехноПоставка»",
    warehouse: "Основной склад",
    status: "В работе",
    comment: "Сформировано из модуля прогнозирования закупок",
};

const MOCK_ITEMS = [
    {
        id: 1,
        productId: 101,
        sku: "EL-001",
        name: "Беспроводные наушники Pro",
        qty: 50,
        price: 3200,
    },
    { id: 2, productId: 102, sku: "AC-014", name: "Кабель USB-C 2м", qty: 100, price: 120 },
];

export const DocumentPage = () => {
    const { documentId } = useParams();

    const totalSum = MOCK_ITEMS.reduce((sum, item) => sum + item.qty * item.price, 0);

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <Flex direction="column" gap="xs">
                    <Link to="/documents" className={styles.muted}>
                        ← Назад к документам
                    </Link>
                    <h1>
                        {MOCK_DOCUMENT.type} № {MOCK_DOCUMENT.number}
                    </h1>
                </Flex>

                <Flex wrap="wrap" gap="sm">
                    <Button variant="secondary">Экспорт</Button>
                    <Button>Провести документ</Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="sm" className={styles.card}>
                <Flex justify="space-between" wrap="wrap" gap="md">
                    <div>
                        <span className={styles.muted}>Контрагент: </span>
                        <strong>{MOCK_DOCUMENT.counterparty}</strong>
                    </div>
                    <div>
                        <span className={styles.muted}>Склад: </span>
                        <strong>{MOCK_DOCUMENT.warehouse}</strong>
                    </div>
                    <div>
                        <span className={styles.muted}>Дата: </span>
                        <span>{MOCK_DOCUMENT.date}</span>
                    </div>
                    <div>
                        <span className={styles.muted}>Статус: </span>
                        <strong>{MOCK_DOCUMENT.status}</strong>
                    </div>
                </Flex>

                {MOCK_DOCUMENT.comment && (
                    <span className={styles.muted}>Комментарий: {MOCK_DOCUMENT.comment}</span>
                )}
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <Flex justify="space-between" align="center">
                    <h3>Состав документа (ID: {documentId})</h3>
                    <Button variant="secondary">+ Добавить товар</Button>
                </Flex>

                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Артикул</th>
                            <th>Товар</th>
                            <th>Количество</th>
                            <th>Цена</th>
                            <th>Сумма</th>
                        </tr>
                    </thead>
                    <tbody>
                        {MOCK_ITEMS.map((item) => (
                            <tr key={item.id}>
                                <td className={styles.muted}>{item.sku}</td>
                                <td>
                                    <Link to={`/product/${item.productId}`}>{item.name}</Link>
                                </td>
                                <td>{item.qty} шт.</td>
                                <td>{item.price.toLocaleString()} ₽</td>
                                <td>{(item.qty * item.price).toLocaleString()} ₽</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <Flex justify="flex-end">
                    <h3>Итого: {totalSum.toLocaleString()} ₽</h3>
                </Flex>
            </Flex>
        </Flex>
    );
};
