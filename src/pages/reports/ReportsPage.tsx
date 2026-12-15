import styles from "./ReportsPage.module.scss";
import { useState } from "react";
import { Button, Flex, Input, ProgressBar, Select, SpinnerLoader } from "@/shared/ui";
import { useWarehouses } from "@/entities/warehouse";
import { useCategories } from "@/entities/category";
import {
    useStocksReport,
    useSalesByCategoryReport,
    useAbcReport,
    useTurnoverReport,
    useDeficitReport,
    type ReportFilters,
    type ReportType,
} from "@/entities/report";
import { exportObjectsToXlsx } from "@/shared/lib/utils";
import { toast } from "sonner";

const REPORT_OPTIONS = [
    { value: "salesByCategory", label: "1. Продажи по товарным категориям" },
    { value: "stocks", label: "2. Остатки товаров на складах" },
    { value: "abc", label: "3. ABC-анализ товарного ассортимента" },
    { value: "turnover", label: "4. Оборачиваемость товарных запасов" },
    { value: "deficit", label: "5. Товары с риском дефицита" },
];

const getDefaultDates = () => {
    const now = new Date();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return {
        from: monthAgo.toISOString().slice(0, 10),
        to: now.toISOString().slice(0, 10),
    };
};

export const ReportsPage = () => {
    const defaults = getDefaultDates();

    const [reportType, setReportType] = useState<ReportType>("salesByCategory");
    const [dateFrom, setDateFrom] = useState(defaults.from);
    const [dateTo, setDateTo] = useState(defaults.to);
    const [warehouse, setWarehouse] = useState("all");
    const [category, setCategory] = useState("all");

    const [appliedFilters, setAppliedFilters] = useState<ReportFilters>({
        dateFrom: defaults.from,
        dateTo: defaults.to,
        warehouseId: "all",
        categoryId: "all",
    });

    const { data: warehouses = [] } = useWarehouses();
    const { data: categories = [] } = useCategories();

    const stocksQuery = useStocksReport(appliedFilters, reportType === "stocks");
    const salesQuery = useSalesByCategoryReport(appliedFilters, reportType === "salesByCategory");
    const abcQuery = useAbcReport(appliedFilters, reportType === "abc");
    const turnoverQuery = useTurnoverReport(appliedFilters, reportType === "turnover");
    const deficitQuery = useDeficitReport(appliedFilters, reportType === "deficit");

    const handleBuildReport = () => {
        setAppliedFilters({
            dateFrom,
            dateTo,
            warehouseId: warehouse,
            categoryId: category,
        });
    };

    const isLoading =
        (reportType === "salesByCategory" && salesQuery.isLoading) ||
        (reportType === "stocks" && stocksQuery.isLoading) ||
        (reportType === "abc" && abcQuery.isLoading) ||
        (reportType === "turnover" && turnoverQuery.isLoading) ||
        (reportType === "deficit" && deficitQuery.isLoading);

    const handleExportExcel = async () => {
        try {
            let exported = false;

            if (reportType === "stocks") {
                const rows = stocksQuery.data ?? [];
                exported = await exportObjectsToXlsx(
                    `ostatki_${appliedFilters.dateTo}.xlsx`,
                    rows,
                    [
                        { header: "Артикул", type: String, value: (r) => r.sku, width: 16 },
                        { header: "Товар", type: String, value: (r) => r.name, width: 32 },
                        { header: "Склад", type: String, value: (r) => r.warehouse, width: 22 },
                        { header: "Остаток", type: Number, value: (r) => r.qty, width: 14 },
                        { header: "Ед. изм.", type: String, value: (r) => r.unit, width: 10 },
                    ],
                );
            } else if (reportType === "salesByCategory") {
                const rows = salesQuery.data ?? [];
                exported = await exportObjectsToXlsx(
                    `prodazhi_po_kategoriyam_${appliedFilters.dateFrom}_${appliedFilters.dateTo}.xlsx`,
                    rows,
                    [
                        { header: "Категория", type: String, value: (r) => r.category, width: 25 },
                        { header: "Продано, шт.", type: Number, value: (r) => r.sold, width: 15 },
                        { header: "Выручка, ₽", type: Number, value: (r) => r.revenue, width: 18 },
                        {
                            header: "Средний чек, ₽",
                            type: Number,
                            value: (r) => r.avgCheck,
                            width: 18,
                        },
                        { header: "Доля, %", type: Number, value: (r) => r.share, width: 12 },
                        { header: "Динамика", type: String, value: (r) => r.growth, width: 14 },
                    ],
                );
            } else if (reportType === "abc") {
                const rows = abcQuery.data ?? [];
                exported = await exportObjectsToXlsx(
                    `abc_analiz_${appliedFilters.dateFrom}_${appliedFilters.dateTo}.xlsx`,
                    rows,
                    [
                        { header: "Артикул", type: String, value: (r) => r.sku, width: 16 },
                        { header: "Товар", type: String, value: (r) => r.name, width: 32 },
                        { header: "Выручка, ₽", type: Number, value: (r) => r.revenue, width: 18 },
                        { header: "Доля, %", type: Number, value: (r) => r.share, width: 12 },
                        { header: "Группа ABC", type: String, value: (r) => r.group, width: 14 },
                    ],
                );
            } else if (reportType === "turnover") {
                const rows = turnoverQuery.data ?? [];
                exported = await exportObjectsToXlsx(
                    `oborachivaemost_${appliedFilters.dateFrom}_${appliedFilters.dateTo}.xlsx`,
                    rows,
                    [
                        { header: "Артикул", type: String, value: (r) => r.sku, width: 16 },
                        { header: "Товар", type: String, value: (r) => r.name, width: 32 },
                        {
                            header: "Средний запас",
                            type: Number,
                            value: (r) => r.avgStock,
                            width: 16,
                        },
                        {
                            header: "Себестоимость, ₽",
                            type: Number,
                            value: (r) => r.cogs,
                            width: 18,
                        },
                        { header: "Коэффициент", type: Number, value: (r) => r.ratio, width: 15 },
                        { header: "Статус", type: String, value: (r) => r.status, width: 15 },
                    ],
                );
            } else if (reportType === "deficit") {
                const rows = deficitQuery.data ?? [];
                exported = await exportObjectsToXlsx(
                    `deficit_${appliedFilters.dateTo}.xlsx`,
                    rows,
                    [
                        { header: "Артикул", type: String, value: (r) => r.sku, width: 16 },
                        { header: "Товар", type: String, value: (r) => r.name, width: 32 },
                        {
                            header: "Текущий остаток",
                            type: Number,
                            value: (r) => r.stock,
                            width: 18,
                        },
                        {
                            header: "Расход в день",
                            type: Number,
                            value: (r) => r.dailySales,
                            width: 16,
                        },
                        {
                            header: "Дней до исчерпания",
                            type: Number,
                            value: (r) => r.daysLeft,
                            width: 20,
                        },
                    ],
                );
            }

            if (exported) {
                toast.success("Отчёт успешно экспортирован в Excel");
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            toast.error(`Ошибка при экспорте в Excel: ${message}`);
        }
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Аналитические отчёты</h1>
                <Flex wrap="wrap" gap="sm">
                    <Button variant="secondary" onClick={() => void handleExportExcel()}>
                        Экспорт в Excel (.xlsx)
                    </Button>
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
                    <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />

                    <Select
                        value={warehouse}
                        onChange={(val) => setWarehouse(String(val))}
                        options={[
                            { value: "all", label: "Все склады" },
                            ...warehouses.map((w) => ({
                                value: String(w.warehouse_id),
                                label: w.warehouse_name,
                            })),
                        ]}
                    />

                    <Select
                        value={category}
                        onChange={(val) => setCategory(String(val))}
                        options={[
                            { value: "all", label: "Все категории" },
                            ...categories.map((c) => ({
                                value: String(c.category_id),
                                label: c.category_name,
                            })),
                        ]}
                    />

                    <Button onClick={handleBuildReport}>Сформировать</Button>
                </Flex>
            </Flex>

            {reportType === "salesByCategory" && (salesQuery.data?.length ?? 0) > 0 && (
                <Flex direction="column" gap="md" className={styles.card}>
                    <h3>Доля категорий в выручке</h3>
                    <Flex direction="column" gap="sm">
                        {salesQuery.data!.map((row) => (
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

                {isLoading ? (
                    <SpinnerLoader />
                ) : (
                    <>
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
                                    {(stocksQuery.data ?? []).map((row) => (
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
                                    {(salesQuery.data ?? []).map((row) => (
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
                                    {(abcQuery.data ?? []).map((row) => (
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
                                    {(turnoverQuery.data ?? []).map((row) => (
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
                                    {(deficitQuery.data ?? []).map((row) => (
                                        <tr key={row.sku}>
                                            <td className={styles.muted}>{row.sku}</td>
                                            <td>{row.name}</td>
                                            <td>{row.stock} шт.</td>
                                            <td>{row.dailySales} шт./день</td>
                                            <td className={row.daysLeft < 3 ? styles.danger : ""}>
                                                {row.daysLeft === 999
                                                    ? "Нет расхода"
                                                    : `${row.daysLeft} дн.`}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </>
                )}
            </Flex>
        </Flex>
    );
};
