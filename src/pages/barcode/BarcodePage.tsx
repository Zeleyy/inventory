import styles from "./BarcodePage.module.scss";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import clsx from "clsx";
import { EmptyState, Flex, Input, SpinnerLoader } from "@/shared/ui";
import { Ean13Barcode, useBarcodeStore, useProductByBarcode } from "@/entities/product";

export const BarcodePage = () => {
    const inputRef = useRef<HTMLInputElement>(null);
    const barcode = useBarcodeStore((s) => s.barcode);
    const setBarcode = useBarcodeStore((s) => s.setBarcode);
    const [searchBarcode, setSearchBarcode] = useState(barcode);
    const { data: product, isLoading } = useProductByBarcode(searchBarcode);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const active = document.activeElement as HTMLElement | null;
            if (
                active &&
                (active.tagName === "INPUT" ||
                    active.tagName === "TEXTAREA" ||
                    active.isContentEditable)
            ) {
                return;
            }

            const isPaste = (e.ctrlKey || e.metaKey) && !e.altKey && e.code === "KeyV";

            if (isPaste) {
                inputRef.current?.focus();
                return;
            }

            if (e.ctrlKey || e.metaKey || e.altKey) return;

            if (e.key.length === 1) {
                inputRef.current?.focus();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLInputElement>) => {
            if (e.key === "Enter") {
                e.preventDefault();
                const value = e.currentTarget.value.trim();
                if (!value) return;

                setSearchBarcode(value);
                inputRef.current?.select();
            }
        },
        [setSearchBarcode],
    );

    return (
        <>
            <Input
                ref={inputRef}
                value={barcode}
                type="text"
                maxLength={13}
                placeholder="Начните ввод или отсканируйте штрих-код"
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                    const newValue = e.target.value.replace(/\D/g, "");
                    setBarcode(newValue);

                    if (!newValue) {
                        setSearchBarcode("");
                        return;
                    }

                    if (newValue.length === 13) {
                        setSearchBarcode(newValue);
                        e.currentTarget.select();
                    }
                }}
                onKeyDown={handleKeyDown}
            />

            <Flex direction="column" align="center">
                {!searchBarcode ? (
                    <EmptyState title="Начните ввод или отсканируйте штрих-код" />
                ) : isLoading ? (
                    <SpinnerLoader />
                ) : !product ? (
                    <EmptyState title="Ничего не найдено" />
                ) : (
                    <Flex direction="column" gap="sm" className="card" fullWidth>
                        <Link
                            to={`/product/${product.category_id}`}
                            className={clsx("link", styles.title)}
                        >
                            {product.product_name}
                        </Link>

                        <div className={styles.grid}>
                            <Flex direction="column" gap="sm" className="card">
                                <Flex justify="space-between">
                                    <span className="muted">Категория</span>
                                    <span>{product.category_name || "—"}</span>
                                </Flex>
                                <Flex justify="space-between">
                                    <span className="muted">Поставщик</span>
                                    <span>{product.company_name || "—"}</span>
                                </Flex>
                                <Flex justify="space-between">
                                    <span className="muted">Цена закупа</span>
                                    <span>{product.purchase_price} ₽</span>
                                </Flex>
                                <Flex justify="space-between">
                                    <span className="muted">Цена продажи</span>
                                    <span>{product.sale_price} ₽</span>
                                </Flex>
                                <Flex justify="space-between">
                                    <span className="muted">Мин. партия заказа</span>
                                    <span>
                                        {product.min_order_qty} {product.unit}.
                                    </span>
                                </Flex>
                            </Flex>

                            <Flex direction="column" align="center" gap="sm" className="card">
                                <Ean13Barcode value={product.barcode} />
                            </Flex>
                        </div>
                    </Flex>
                )}
            </Flex>
        </>
    );
};
