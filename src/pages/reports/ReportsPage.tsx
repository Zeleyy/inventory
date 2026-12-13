import styles from "./ReportsPage.module.scss";
import { useState } from "react";
import { Button, Flex, Input, ProgressBar, Select } from "@/shared/ui";

type ReportType = "stocks" | "salesByCategory" | "abc" | "turnover" | "deficit";

const REPORT_OPTIONS = [
    { value: "stocks", label: "1. Остатки товаров на складах" },
    { value: "salesByCategory", label: "2. Продажи по товарным категориям" },
    { value: "abc", label: "3. ABC-анализ товарного ассортимента" },
    { value: "turnover", label: "4. Оборачиваемость товарных запасов" },
    { value: "deficit", label: "5. Товары с риском дефицита" },
];

const MOCK_STOCKS_REPORT = [
    {
        sku: "EL-001",
        name: "Беспроводные наушники Pro",
        warehouse: "Основной склад",
        qty: 45,
        unit: "шт.",
    },
    { sku: "AC-014", name: "Кабель USB-C 2м", warehouse: "Основной склад", qty: 4, unit: "шт." },
    {
        sku: "EL-009",
        name: "Зарядное устройство 65W",
        warehouse: "Розничный магазин",
        qty: 0,
        unit: "шт.",
    },
];

const MOCK_SALES_CATEGORY = [
    {
        category: "Электроника",
        sold: 730,
        revenue: 626000,
        avgCheck: 4850,
        share: 65,
        growth: "+14%",
    },
    {
        category: "Аксессуары",
        sold: 1240,
        revenue: 210000,
        avgCheck: 890,
        share: 22,
        growth: "+5%",
    },
    {
        category: "Комплектующие",
        sold: 190,
        revenue: 125000,
        avgCheck: 3100,
        share: 13,
        growth: "-3%",
    },
];

const MOCK_ABC = [
    { sku: "EL-001", name: "Беспроводные наушники Pro", revenue: 378000, share: 52, group: "A" },
    { sku: "AC-014", name: "Кабель USB-C 2м", revenue: 294000, share: 33, group: "B" },
    { sku: "EL-009", name: "Зарядное устройство 65W", revenue: 54000, share: 15, group: "C" },
];

const MOCK_TURNOVER = [
    {
        sku: "AC-014",
        name: "Кабель USB-C 2м",
        avgStock: 40,
        cogs: 117600,
        ratio: 2.94,
        status: "Норма",
    },
    {
        sku: "EL-009",
        name: "Зарядное устройство 65W",
        avgStock: 30,
        cogs: 21000,
        ratio: 0.7,
        status: "Залежалый",
    },
];

const MOCK_DEFICIT = [
    { sku: "AC-014", name: "Кабель USB-C 2м", stock: 4, dailySales: 2.5, daysLeft: 1.6 },
    { sku: "EL-009", name: "Зарядное устройство 65W", stock: 0, dailySales: 1.2, daysLeft: 0 },
];

export const ReportsPage = () => {
    const [reportType, setReportType] = useState<ReportType>("salesByCategory");
    const [dateFrom, setDateFrom] = useState("2026-11-13");
    const [dateTo, setDateTo] = useState("2026-12-13");
    const [warehouse, setWarehouse] = useState("all");
    const [category, setCategory] = useState("all");

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Аналитические отчёты</h1>
                <Flex wrap="wrap" gap="sm">
                    <Button variant="secondary">Экспорт в Excel (.xlsx)</Button>
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <Flex align="center" wrap="wrap" gap="md">
                    <Select
                        value={reportType}
                        onChange={(val) => setReportType(val as ReportType)}
                        options={REPORT_OPTIONS}
                    />

                    <Input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                    />
                    <span>—</span>
                    <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />

                    <Select
                        value={warehouse}
                        onChange={(val) => setWarehouse(String(val))}
                        options={[
                            { value: "all", label: "Все склады" },
                            { value: "1", label: "Основной склад" },
                            { value: "2", label: "Розничный магазин" },
                        ]}
                    />

                    <Select
                        value={category}
                        onChange={(val) => setCategory(String(val))}
                        options={[
                            { value: "all", label: "Все категории" },
                            { value: "1", label: "Электроника" },
                            { value: "2", label: "Аксессуары" },
                        ]}
                    />

                    <Button>Сформировать</Button>
                </Flex>
            </Flex>

            {reportType === "salesByCategory" && (
                <Flex direction="column" gap="md" className={styles.card}>
                    <h3>Доля категорий в выручке</h3>
                    <Flex direction="column" gap="sm">
                        {MOCK_SALES_CATEGORY.map((row) => (
                            <Flex key={row.category} direction="column" gap="xs">
                                <Flex justify="space-between">
                                    <span>{row.category}</span>
                                    <span className={styles.muted}>
                                        {row.share}% ({row.revenue.toLocaleString()} ₽)
                                    </span>
                                </Flex>
                                <ProgressBar value={row.share} />
                            </Flex>
                        ))}
                    </Flex>
                </Flex>
            )}

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>Результаты отчёта</h3>

                {reportType === "stocks" && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Артикул</th>
                                <th>Товар</th>
                                <th>Склад</th>
                                <th>Остаток</th>
                                <th>Ед. изм.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_STOCKS_REPORT.map((row) => (
                                <tr key={`${row.sku}-${row.warehouse}`}>
                                    <td className={styles.muted}>{row.sku}</td>
                                    <td>{row.name}</td>
                                    <td>{row.warehouse}</td>
                                    <td className={row.qty === 0 ? styles.danger : ""}>
                                        {row.qty}
                                    </td>
                                    <td>{row.unit}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {reportType === "salesByCategory" && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Категория</th>
                                <th>Продано, шт.</th>
                                <th>Выручка</th>
                                <th>Средний чек</th>
                                <th>Доля в выручке</th>
                                <th>Динамика</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_SALES_CATEGORY.map((row) => (
                                <tr key={row.category}>
                                    <td>{row.category}</td>
                                    <td>{row.sold}</td>
                                    <td>{row.revenue.toLocaleString()} ₽</td>
                                    <td>{row.avgCheck.toLocaleString()} ₽</td>
                                    <td>{row.share}%</td>
                                    <td>{row.growth}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {reportType === "abc" && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Артикул</th>
                                <th>Товар</th>
                                <th>Выручка</th>
                                <th>Доля, %</th>
                                <th>Группа ABC</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_ABC.map((row) => (
                                <tr key={row.sku}>
                                    <td className={styles.muted}>{row.sku}</td>
                                    <td>{row.name}</td>
                                    <td>{row.revenue.toLocaleString()} ₽</td>
                                    <td>{row.share}%</td>
                                    <td>
                                        <strong>Группа {row.group}</strong>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {reportType === "turnover" && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Артикул</th>
                                <th>Товар</th>
                                <th>Средний запас</th>
                                <th>Себестоимость продаж</th>
                                <th>Коэф. оборачиваемости</th>
                                <th>Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_TURNOVER.map((row) => (
                                <tr key={row.sku}>
                                    <td className={styles.muted}>{row.sku}</td>
                                    <td>{row.name}</td>
                                    <td>{row.avgStock} шт.</td>
                                    <td>{row.cogs.toLocaleString()} ₽</td>
                                    <td>{row.ratio}</td>
                                    <td className={row.ratio < 1 ? styles.danger : ""}>
                                        {row.status}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                {reportType === "deficit" && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Артикул</th>
                                <th>Товар</th>
                                <th>Текущий остаток</th>
                                <th>Среднедневные продажи</th>
                                <th>Дней до исчерпания</th>
                            </tr>
                        </thead>
                        <tbody>
                            {MOCK_DEFICIT.map((row) => (
                                <tr key={row.sku}>
                                    <td className={styles.muted}>{row.sku}</td>
                                    <td>{row.name}</td>
                                    <td>{row.stock} шт.</td>
                                    <td>{row.dailySales} шт./день</td>
                                    <td className={row.daysLeft < 3 ? styles.danger : ""}>
                                        {row.daysLeft} дн.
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
