import styles from "./ProcurementPage.module.scss";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button, Flex, Input, Select, SpinnerLoader } from "@/shared/ui";
import { useProducts } from "@/entities/product";
import { useWarehouses } from "@/entities/warehouse";
import {
    useProductWeeklySales,
    useProductForecasts,
    useSaveForecast,
    type ForecastMethod,
} from "@/entities/forecast";
import { useCreateDocument, DocumentType, DocumentStatus } from "@/entities/document";
import { toast } from "sonner";

const ADJUSTMENT_REASONS = [
    { value: "Планируемая акция", label: "Планируемая акция" },
    { value: "Сезонный рост", label: "Сезонный рост" },
    { value: "Инфоповод", label: "Инфоповод" },
    { value: "Другое", label: "Другое" },
];

export const ProcurementPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const { data: products = [], isLoading: isProductsLoading } = useProducts();
    const { data: warehouses = [] } = useWarehouses();
    const { mutateAsync: saveForecast, isPending: isSaving } = useSaveForecast();
    const { mutateAsync: createDocument, isPending: isCreatingOrder } = useCreateDocument();

    const [search, setSearch] = useState("");
    const [selectedProductId, setSelectedProductId] = useState<number>(
        Number(searchParams.get("productId")) || 0,
    );
    const [method, setMethod] = useState<ForecastMethod>("moving_average");
    const [periodN, setPeriodN] = useState<number>(3);
    const [alpha, setAlpha] = useState<number>(0.3);

    // Состояние ручной корректировки
    const [isAdjustOpen, setIsAdjustOpen] = useState(false);
    const [adjustMode, setAdjustMode] = useState<"coef" | "manual">("coef");
    const [coef, setCoef] = useState<number>(1.5);
    const [manualValue, setManualValue] = useState<number>(0);
    const [reason, setReason] = useState<string>("Планируемая акция");
    const [appliedAdjustment, setAppliedAdjustment] = useState<{
        forecast: number;
        factor: number | null;
        reason: string;
    } | null>(null);

    // Выбираем первый товар после загрузки списка, если не передан в URL
    useEffect(() => {
        if (products.length > 0 && !products.some((p) => p.product_id === selectedProductId)) {
            setSelectedProductId(products[0].product_id);
        }
    }, [products, selectedProductId]);

    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        return products.filter(
            (p) =>
                p.product_name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query),
        );
    }, [products, search]);

    const product = products.find((p) => p.product_id === selectedProductId) ?? products[0] ?? null;

    const activeId = product?.product_id ?? 0;
    const { data: weeklySales = [] } = useProductWeeklySales(activeId, 10);
    const { data: forecastHistory = [] } = useProductForecasts(activeId);

    // Расчёт базового прогноза
    const baseForecast = useMemo(() => {
        if (weeklySales.length === 0) return 0;
        const values = weeklySales.map((w) => w.quantity);

        if (method === "moving_average") {
            const count = Math.max(1, Math.min(periodN, values.length));
            const slice = values.slice(-count);
            const sum = slice.reduce((acc, val) => acc + val, 0);
            return Math.round(sum / count);
        }

        const safeAlpha = Math.min(1, Math.max(0.01, alpha));
        let forecast = values[0];
        for (let i = 1; i < values.length; i++) {
            forecast = safeAlpha * values[i] + (1 - safeAlpha) * forecast;
        }
        return Math.round(forecast);
    }, [weeklySales, method, periodN, alpha]);

    const activeForecast = appliedAdjustment ? appliedAdjustment.forecast : baseForecast;
    const currentStock = product?.total_quantity ?? 0;
    const minBatch = product?.min_order_qty || 1;

    const neededQty = activeForecast - currentStock;
    const recommendedQty = neededQty <= 0 ? 0 : Math.ceil(neededQty / minBatch) * minBatch;

    const handleSelectProduct = (id: number) => {
        setSelectedProductId(id);
        setAppliedAdjustment(null);
        setIsAdjustOpen(false);
    };

    const handleOpenAdjust = () => {
        setManualValue(activeForecast);
        setIsAdjustOpen(true);
    };

    const handleApplyAdjustment = () => {
        if (adjustMode === "coef") {
            const nextForecast = Math.round(baseForecast * coef);
            setAppliedAdjustment({ forecast: nextForecast, factor: coef, reason });
        } else {
            const nextForecast = Math.max(0, Math.round(manualValue));
            const derivedFactor =
                baseForecast > 0 ? Number((nextForecast / baseForecast).toFixed(2)) : null;
            setAppliedAdjustment({ forecast: nextForecast, factor: derivedFactor, reason });
        }
        setIsAdjustOpen(false);
    };

    const buildForecastPayload = () => ({
        product_id: activeId,
        method,
        method_param: method === "moving_average" ? periodN : alpha,
        calculated_qty: baseForecast,
        adjusted_qty: appliedAdjustment ? appliedAdjustment.forecast : null,
        correction_factor: appliedAdjustment ? appliedAdjustment.factor : null,
        is_manual: appliedAdjustment ? (1 as const) : (0 as const),
        adjustment_reason: appliedAdjustment ? appliedAdjustment.reason : null,
        recommended_order_qty: recommendedQty,
    });

    const handleSaveForecast = async () => {
        if (!product) return;
        try {
            await saveForecast(buildForecastPayload());
            toast.success("Прогноз сохранён в историю");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка сохранения прогноза");
        }
    };

    const handleCreateOrder = async () => {
        if (!product || recommendedQty <= 0) return;

        try {
            // 1. Фиксируем прогноз в demand_forecasts
            await saveForecast(buildForecastPayload());

            // 2. Создаём документ «Заказ поставщику» (order)
            const defaultWarehouseId = warehouses[0]?.warehouse_id ?? null;
            const docId = await createDocument({
                doc_type: DocumentType.Order,
                status: DocumentStatus.Draft,
                warehouse_id: defaultWarehouseId,
                supplier_id: product.supplier_id,
                discount_amount: 0,
                manager_id: null,
                due_date: Date.now() + 7 * 24 * 60 * 60 * 1000,
                items: [
                    {
                        product_id: product.product_id,
                        quantity: recommendedQty,
                        price: product.purchase_price,
                        cost: product.purchase_price,
                        discount: 0,
                    },
                ],
            });

            toast.success("Заказ поставщику сформирован");
            navigate(`/document/${docId}`);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка создания заказа");
        }
    };

    if (isProductsLoading) {
        return <SpinnerLoader />;
    }

    if (!product) {
        return (
            <Flex direction="column" gap="md">
                <h1>Прогнозирование и закупки</h1>
                <p className={styles.muted}>В справочнике пока нет товаров для расчёта прогноза.</p>
            </Flex>
        );
    }

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Прогнозирование и закупки</h1>
            </Flex>

            <Flex align="center" wrap="wrap" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск товара по названию или SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <Select
                    value={String(product.product_id)}
                    onChange={(val) => handleSelectProduct(Number(val))}
                    options={filteredProducts.map((p) => ({
                        value: String(p.product_id),
                        label: `${p.sku} — ${p.product_name}`,
                    }))}
                />

                <span className={styles.muted}>
                    Поставщик: {product.company_name || "Не указан"}
                </span>
            </Flex>

            <div className={styles.grid}>
                <Flex direction="column" gap="md" className={styles.card}>
                    <h3>История продаж (последние {weeklySales.length} недель)</h3>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Неделя</th>
                                <th>Продано, {product.unit}.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {weeklySales.map((row) => (
                                <tr key={row.weekLabel}>
                                    <td className={styles.muted}>{row.weekLabel}</td>
                                    <td>
                                        {row.quantity} {product.unit}.
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Flex>

                <Flex direction="column" gap="md" className={styles.card}>
                    <h3>Параметры прогноза</h3>

                    <Flex direction="column" gap="xs">
                        <span className={styles.muted}>Метод расчёта</span>
                        <Select
                            value={method}
                            onChange={(val) => {
                                setMethod(val as ForecastMethod);
                                setAppliedAdjustment(null);
                            }}
                            options={[
                                {
                                    value: "moving_average",
                                    label: "Скользящее среднее (Moving Average)",
                                },
                                {
                                    value: "exponential_smoothing",
                                    label: "Экспоненциальное сглаживание (Exponential Smooth)",
                                },
                            ]}
                        />
                    </Flex>

                    {method === "moving_average" ? (
                        <Flex direction="column" gap="xs">
                            <span className={styles.muted}>Количество недель (n)</span>
                            <Input
                                type="number"
                                min={1}
                                max={Math.max(1, weeklySales.length)}
                                value={periodN}
                                onChange={(e) => {
                                    setPeriodN(Number(e.target.value) || 1);
                                    setAppliedAdjustment(null);
                                }}
                            />
                        </Flex>
                    ) : (
                        <Flex direction="column" gap="xs">
                            <span className={styles.muted}>
                                Коэффициент сглаживания α (0 &lt; α ≤ 1)
                            </span>
                            <Input
                                type="number"
                                step={0.1}
                                min={0.1}
                                max={1}
                                value={alpha}
                                onChange={(e) => {
                                    setAlpha(Number(e.target.value) || 0.3);
                                    setAppliedAdjustment(null);
                                }}
                            />
                        </Flex>
                    )}

                    <Button variant="secondary" onClick={() => setAppliedAdjustment(null)}>
                        Сбросить корректировку
                    </Button>
                </Flex>
            </div>

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>Результаты расчёта</h3>

                <div className={styles.metricsGrid}>
                    <Flex direction="column" gap="xs" className={styles.metricBox}>
                        <span className={styles.muted}>Рассчитанный прогноз спроса</span>
                        <h2>
                            {activeForecast} {product.unit}.
                        </h2>
                        {appliedAdjustment && (
                            <span className={styles.muted}>
                                Скорректировано ({appliedAdjustment.reason})
                            </span>
                        )}
                    </Flex>

                    <Flex direction="column" gap="xs" className={styles.metricBox}>
                        <span className={styles.muted}>Текущий остаток</span>
                        <h2>
                            {currentStock} {product.unit}.
                        </h2>
                    </Flex>

                    <Flex direction="column" gap="xs" className={styles.metricBox}>
                        <span className={styles.muted}>Минимальная партия</span>
                        <h2>
                            {minBatch} {product.unit}.
                        </h2>
                    </Flex>
                </div>

                <div className={styles.recommendation} data-needed={recommendedQty > 0}>
                    {recommendedQty > 0
                        ? `Рекомендуемый объем закупки на следующую неделю: ${recommendedQty} ${product.unit}.`
                        : "Закупка не требуется. Остатков достаточно."}
                </div>

                <Flex wrap="wrap" gap="sm">
                    <Button variant="secondary" onClick={handleOpenAdjust}>
                        Скорректировать прогноз
                    </Button>
                    <Button variant="secondary" onClick={handleSaveForecast} disabled={isSaving}>
                        Сохранить расчёт
                    </Button>
                    <Button
                        disabled={recommendedQty <= 0 || isCreatingOrder || isSaving}
                        onClick={handleCreateOrder}
                    >
                        Создать заказ поставщику
                    </Button>
                </Flex>
            </Flex>

            {isAdjustOpen && (
                <Flex direction="column" gap="md" className={styles.card}>
                    <h3>
                        Ручная корректировка прогноза (базовый: {baseForecast} {product.unit}.)
                    </h3>

                    <Flex wrap="wrap" gap="md">
                        <Flex direction="column" gap="xs">
                            <span className={styles.muted}>Причина корректировки</span>
                            <Select
                                value={reason}
                                onChange={(val) => setReason(String(val))}
                                options={ADJUSTMENT_REASONS}
                            />
                        </Flex>

                        <Flex direction="column" gap="xs">
                            <span className={styles.muted}>Способ ввода</span>
                            <Select
                                value={adjustMode}
                                onChange={(val) => setAdjustMode(val as "coef" | "manual")}
                                options={[
                                    { value: "coef", label: "По коэффициенту (напр. 1.5)" },
                                    { value: "manual", label: "Новое значение вручную" },
                                ]}
                            />
                        </Flex>

                        {adjustMode === "coef" ? (
                            <Flex direction="column" gap="xs">
                                <span className={styles.muted}>Коэффициент</span>
                                <Input
                                    type="number"
                                    step={0.1}
                                    min={0.1}
                                    value={coef}
                                    onChange={(e) => setCoef(Number(e.target.value) || 1)}
                                />
                            </Flex>
                        ) : (
                            <Flex direction="column" gap="xs">
                                <span className={styles.muted}>
                                    Новый прогноз ({product.unit}.)
                                </span>
                                <Input
                                    type="number"
                                    min={0}
                                    value={manualValue}
                                    onChange={(e) => setManualValue(Number(e.target.value) || 0)}
                                />
                            </Flex>
                        )}
                    </Flex>

                    <Flex gap="sm">
                        <Button onClick={handleApplyAdjustment}>Применить</Button>
                        <Button variant="secondary" onClick={() => setIsAdjustOpen(false)}>
                            Отмена
                        </Button>
                    </Flex>
                </Flex>
            )}

            <Flex direction="column" gap="md" className={styles.card}>
                <h3>История прогнозов по товару</h3>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Дата</th>
                            <th>Метод</th>
                            <th>Параметр</th>
                            <th>Расчёт</th>
                            <th>Корректировка</th>
                            <th>Причина</th>
                            <th>К заказу</th>
                        </tr>
                    </thead>
                    <tbody>
                        {forecastHistory.length === 0 ? (
                            <tr>
                                <td colSpan={7} className={styles.muted}>
                                    Сохранённых расчётов по этому товару пока нет
                                </td>
                            </tr>
                        ) : (
                            forecastHistory.map((item) => (
                                <tr key={item.forecast_id}>
                                    <td className={styles.muted}>
                                        {new Date(item.created_at).toLocaleString("ru-RU", {
                                            dateStyle: "short",
                                            timeStyle: "short",
                                        })}
                                    </td>
                                    <td>
                                        {item.method === "moving_average"
                                            ? "Скользящее среднее"
                                            : "Экспоненциальное"}
                                    </td>
                                    <td>
                                        {item.method === "moving_average"
                                            ? `n = ${item.method_param}`
                                            : `α = ${item.method_param}`}
                                    </td>
                                    <td>
                                        {item.calculated_qty} {product.unit}.
                                    </td>
                                    <td>
                                        {item.is_manual === 1 && item.adjusted_qty !== null
                                            ? `${item.adjusted_qty} ${product.unit}. (×${item.correction_factor ?? "—"})`
                                            : "—"}
                                    </td>
                                    <td className={styles.muted}>
                                        {item.adjustment_reason || "—"}
                                    </td>
                                    <td>
                                        <strong>
                                            {item.recommended_order_qty} {product.unit}.
                                        </strong>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
