import { useState } from "react";
import { Button, Flex, ProgressBar, Select, SpinnerLoader } from "@/shared/ui";
import styles from "./DashboardPage.module.scss";
import { useDashboardData, type Period } from "./model";

export const DashboardPage = () => {
    const [period, setPeriod] = useState<Period>("month");
    const { data, isLoading, isFetching, refetch } = useDashboardData(period);

    const kpiList = data?.kpi ?? [];
    const dynamicsList = data?.dynamics ?? [];
    const categoryShareList = data?.categoryShare ?? [];
    const topProductsList = data?.topProducts ?? [];

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Панель</h1>

                <Flex align="center" gap="sm">
                    <Select
                        value={period}
                        onChange={(val) => setPeriod(val as Period)}
                        options={[
                            { value: "week", label: "За неделю" },
                            { value: "month", label: "За месяц" },
                            { value: "quarter", label: "За квартал" },
                            { value: "year", label: "За год" },
                        ]}
                    />
                    <Button
                        variant="secondary"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                    >
                        {isFetching ? "Обновление..." : "Обновить"}
                    </Button>
                </Flex>
            </Flex>
            {isLoading ? (
                <Flex align="center" justify="center" fullWidth>
                    <SpinnerLoader />
                </Flex>
            ) : (
                <>
                    <div className={styles.kpiGrid}>
                        {kpiList.map((item) => (
                            <Flex key={item.id} direction="column" gap="xs" className={styles.card}>
                                <span className={styles.muted}>{item.title}</span>
                                <Flex justify="space-between" align="baseline" gap="sm">
                                    <h3>{item.value}</h3>
                                    <span className={styles.delta} data-positive={item.isPositive}>
                                        {item.delta}
                                    </span>
                                </Flex>
                            </Flex>
                        ))}
                    </div>

                    <div className={styles.chartsGrid}>
                        <Flex direction="column" gap="md" className={styles.card}>
                            <h3>Динамика выручки</h3>
                            <Flex
                                align="flex-end"
                                justify="space-between"
                                gap="sm"
                                className={styles.barChart}
                            >
                                {dynamicsList.map((bar) => (
                                    <Flex
                                        key={bar.label}
                                        direction="column"
                                        align="center"
                                        gap="xs"
                                        className={styles.barCol}
                                    >
                                        <div
                                            className={styles.bar}
                                            style={{ height: `${bar.percent}%` }}
                                            title={`${bar.value.toLocaleString()} ₽`}
                                        />
                                        <span className={styles.muted}>{bar.label}</span>
                                    </Flex>
                                ))}
                            </Flex>
                        </Flex>

                        <Flex direction="column" gap="md" className={styles.card}>
                            <h3>Структура продаж по категориям</h3>
                            <Flex direction="column" gap="md">
                                {categoryShareList.map((cat) => (
                                    <Flex key={cat.name} direction="column" gap="xs">
                                        <Flex justify="space-between">
                                            <span>{cat.name}</span>
                                            <span className={styles.muted}>
                                                {cat.share}% ({cat.amount})
                                            </span>
                                        </Flex>
                                        <ProgressBar
                                            key={cat.name}
                                            variant="primary"
                                            value={cat.share}
                                        />
                                    </Flex>
                                ))}
                            </Flex>
                        </Flex>
                    </div>

                    <Flex direction="column" gap="md" className={styles.card}>
                        <h3>Топ-5 продаваемых товаров</h3>
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Товар</th>
                                    <th>Продано</th>
                                    <th>Выручка</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topProductsList.map((product) => (
                                    <tr key={product.id}>
                                        <td>{product.name}</td>
                                        <td>{product.sold} шт.</td>
                                        <td>{product.revenue}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Flex>
                </>
            )}
        </Flex>
    );
};
