import styles from "./ProductsPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";
import { Button, Dropdown, Flex, Input, Select } from "@/shared/ui";
import { exportPriceList } from "@/features/product";
import {
    useProducts,
    useDeleteProduct,
    type ProductListItem,
    useImportProducts,
    Ean13Barcode,
} from "@/entities/product";
import { useCategories } from "@/entities/category";
import { useSuppliers } from "@/entities/supplier";
import { confirm, openModal } from "@/shared/lib/stores";

export const ProductsPage = () => {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [supplier, setSupplier] = useState("all");
    const [isExporting, setIsExporting] = useState(false);

    const { data: products = [] } = useProducts();
    const { data: categories = [] } = useCategories();
    const { data: suppliers = [] } = useSuppliers();
    const { mutateAsync: deleteProduct } = useDeleteProduct();

    const handleExport = async () => {
        setIsExporting(true);
        try {
            await exportPriceList();
        } finally {
            setIsExporting(false);
        }
    };

    const { mutate: importProducts } = useImportProducts();

    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        return products.filter((item) => {
            const matchesSearch =
                item.product_name.toLowerCase().includes(query) ||
                item.sku.toLowerCase().includes(query);
            const matchesCategory = category === "all" || String(item.category_id) === category;
            const matchesSupplier = supplier === "all" || String(item.supplier_id) === supplier;

            return matchesSearch && matchesCategory && matchesSupplier;
        });
    }, [products, search, category, supplier]);

    const deleteHandle = useCallback(
        async (product: ProductListItem) => {
            const ok = await confirm({
                title: "Удалить товар?",
                description: `Вы уверены, что хотите удалить товар "${product.product_name}" (${product.sku})?`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;

            try {
                await deleteProduct(product.product_id);
            } catch (err) {
                await confirm({
                    title: "Удаление невозможно",
                    description:
                        err instanceof Error
                            ? err.message
                            : "Не удалось удалить товар из-за связанных записей.",
                    confirmLabel: "Понятно",
                });
            }
        },
        [deleteProduct],
    );

    const updateHandle = (productId: number) => {
        openModal("updateProduct", { productId });
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Товары</h1>
                <Flex wrap="wrap" gap="sm">
                    <Button variant="secondary" onClick={() => importProducts()}>
                        Импорт (CSV / JSON)
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => void handleExport()}
                        disabled={isExporting}
                    >
                        {isExporting ? "Экспорт..." : "Экспорт прайс-листа"}
                    </Button>
                    <Button onClick={() => openModal("createProduct", {})}>+ Добавить товар</Button>
                </Flex>
            </Flex>

            <Flex align="center" wrap="wrap" gap="md" className="card">
                <Input
                    placeholder="Поиск по названию или артикулу..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <Select
                    value={category}
                    onChange={(val) => setCategory(val)}
                    options={[
                        { value: "all", label: "Все категории" },
                        ...categories.map((c) => ({
                            value: String(c.category_id),
                            label: c.category_name,
                        })),
                    ]}
                />

                <Select
                    value={supplier}
                    onChange={(val) => setSupplier(val)}
                    options={[
                        { value: "all", label: "Все поставщики" },
                        ...suppliers.map((s) => ({
                            value: String(s.supplier_id),
                            label: s.company_name,
                        })),
                    ]}
                />
            </Flex>

            <Flex direction="column" gap="md" className="card">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Артикул</th>
                            <th>Название</th>
                            <th>Категория</th>
                            <th>Поставщик</th>
                            <th>Цена закупа</th>
                            <th>Цена продажи</th>
                            <th>Общий остаток</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredProducts.map((item) => (
                            <Dropdown
                                key={item.product_id}
                                trigger={
                                    <tr className={styles.row}>
                                        <td className="muted">{item.sku}</td>
                                        <td>
                                            <Link
                                                to={`/product/${item.product_id}`}
                                                className={"link"}
                                                onMouseDown={(e) => e.stopPropagation()}
                                            >
                                                {item.product_name}
                                            </Link>
                                        </td>
                                        <td>{item.category_name || "—"}</td>
                                        <td>{item.company_name || "—"}</td>
                                        <td>{item.purchase_price} ₽</td>
                                        <td>{item.sale_price} ₽</td>
                                        <td>
                                            {item.total_quantity} {item.unit}.
                                        </td>
                                        <td>
                                            <Flex gap="xs">
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => updateHandle(item.product_id)}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                >
                                                    Изменить
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    onClick={() => void deleteHandle(item)}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                >
                                                    Удалить
                                                </Button>
                                            </Flex>
                                        </td>
                                    </tr>
                                }
                            >
                                <Ean13Barcode value={item.barcode} />
                            </Dropdown>
                        ))}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
