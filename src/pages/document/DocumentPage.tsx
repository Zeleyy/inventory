import styles from "./DocumentPage.module.scss";
import { Link, useLoaderData } from "react-router";
import { Button, Flex, SpinnerLoader } from "@/shared/ui";
import {
    useDocument,
    usePostDocument,
    useRemoveDocumentItem,
    DocumentType,
    DocumentStatus,
} from "@/entities/document";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { toast } from "sonner";
import { exportObjectsToXlsx } from "@/shared/lib/utils";

const DOC_TYPE_LABELS: Record<DocumentType, { label: string; prefix: string }> = {
    [DocumentType.Receipt]: { label: "Приходная накладная", prefix: "ПН" },
    [DocumentType.Issue]: { label: "Расходная накладная", prefix: "РН" },
    [DocumentType.Sale]: { label: "Реализация", prefix: "РЛ" },
    [DocumentType.Return]: { label: "Возврат", prefix: "ВЗ" },
    [DocumentType.Order]: { label: "Заказ поставщику", prefix: "ЗП" },
};

const DOC_STATUS_LABELS: Record<DocumentStatus, string> = {
    [DocumentStatus.Draft]: "Черновик",
    [DocumentStatus.Posted]: "Проведён",
    [DocumentStatus.Paid]: "Оплачен",
    [DocumentStatus.Overdue]: "Просрочен",
    [DocumentStatus.Cancelled]: "Отменён",
};

export const DocumentPage = () => {
    const { documentId } = useLoaderData<{ documentId: number }>();
    const openModal = useModalStore((s) => s.openModal);

    const { data: doc, isLoading } = useDocument(documentId);
    const { mutateAsync: postDocument, isPending: isPosting } = usePostDocument();
    const { mutateAsync: removeItem } = useRemoveDocumentItem();

    if (isLoading) {
        return <SpinnerLoader />;
    }

    if (!doc) {
        return (
            <Flex direction="column" gap="md">
                <Link to="/documents" className={styles.muted}>
                    ← Назад к документам
                </Link>
                <p>Документ не найден</p>
            </Flex>
        );
    }

    const typeMeta = DOC_TYPE_LABELS[doc.doc_type] ?? { label: doc.doc_type, prefix: "ДОК" };
    const docNumber = `${typeMeta.prefix}-${String(doc.document_id).padStart(4, "0")}`;
    const isDraft = doc.status === DocumentStatus.Draft;

    const handlePost = async () => {
        const ok = await confirm({
            title: "Провести документ?",
            description:
                doc.doc_type === DocumentType.Order
                    ? `Документ ${docNumber} будет переведён в статус «Проведён».`
                    : `Документ ${docNumber} будет проведён, а остатки на складе «${doc.warehouse_name ?? "не указан"}» автоматически обновятся.`,
            cancelLabel: "Отменить",
            confirmLabel: "Провести",
        });
        if (!ok) return;

        try {
            await postDocument(doc.document_id);
            toast.success("Документ успешно проведён");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка проведения документа");
        }
    };

    const handleRemoveItem = async (documentItemId: number, productName: string) => {
        const ok = await confirm({
            title: "Удалить позицию?",
            description: `Убрать «${productName}» из документа?`,
            cancelLabel: "Отменить",
            confirmLabel: "Удалить",
            variant: "danger",
        });
        if (!ok) return;

        try {
            await removeItem({ documentId: doc.document_id, documentItemId });
            toast.success("Позиция удалена");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка удаления позиции");
        }
    };

    const handleExport = async () => {
        if (!doc) return;

        try {
            const exported = await exportObjectsToXlsx(
                `${docNumber}_${new Date(doc.doc_date).toISOString().slice(0, 10)}.xlsx`,
                doc.items,
                [
                    { header: "Артикул", type: String, value: (item) => item.sku, width: 16 },
                    {
                        header: "Наименование товара",
                        type: String,
                        value: (item) => item.product_name,
                        width: 35,
                    },
                    {
                        header: "Количество",
                        type: Number,
                        value: (item) => item.quantity,
                        width: 14,
                    },
                    { header: "Ед. изм.", type: String, value: (item) => item.unit, width: 10 },
                    { header: "Цена, ₽", type: Number, value: (item) => item.price, width: 14 },
                    {
                        header: "Скидка, ₽",
                        type: Number,
                        value: (item) => item.discount,
                        width: 14,
                    },
                    { header: "Сумма, ₽", type: Number, value: (item) => item.total, width: 16 },
                ],
            );

            if (exported) {
                toast.success(`Документ ${docNumber} экспортирован в Excel`);
            }
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Ошибка при экспорте документа");
        }
    };

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <Flex direction="column" gap="xs">
                    <Link to="/documents" className={styles.muted}>
                        ← Назад к документам
                    </Link>
                    <h1>
                        {typeMeta.label} № {docNumber}
                    </h1>
                </Flex>

                <Flex wrap="wrap" gap="xs">
                    <Button
                        variant="secondary"
                        onClick={() => void handleExport()}
                        disabled={doc.items.length === 0}
                    >
                        Экспорт в Excel
                    </Button>

                    {isDraft && (
                        <>
                            <Button
                                variant="secondary"
                                onClick={() => openModal("updateDocument", { documentId })}
                            >
                                Редактировать
                            </Button>
                            <Button
                                onClick={() => void handlePost()}
                                disabled={isPosting || doc.items.length === 0}
                            >
                                {isPosting ? "Проведение..." : "Провести документ"}
                            </Button>
                        </>
                    )}
                </Flex>
            </Flex>

            <Flex direction="column" gap="sm" className={styles.card}>
                <Flex justify="space-between" wrap="wrap" gap="md">
                    <div>
                        <span className={styles.muted}>Контрагент: </span>
                        <strong>{doc.company_name || "—"}</strong>
                    </div>
                    <div>
                        <span className={styles.muted}>Склад: </span>
                        <strong>{doc.warehouse_name || "—"}</strong>
                    </div>
                    <div>
                        <span className={styles.muted}>Дата: </span>
                        <span>{new Date(doc.doc_date).toLocaleDateString("ru-RU")}</span>
                    </div>
                    <div>
                        <span className={styles.muted}>Статус: </span>
                        <strong>{DOC_STATUS_LABELS[doc.status] ?? doc.status}</strong>
                    </div>
                </Flex>

                <Flex justify="space-between" wrap="wrap" gap="md">
                    <div>
                        <span className={styles.muted}>Ответственный: </span>
                        <span>{doc.manager_name || "—"}</span>
                    </div>
                    {doc.due_date && (
                        <div>
                            <span className={styles.muted}>Срок оплаты: </span>
                            <span>{new Date(doc.due_date).toLocaleDateString("ru-RU")}</span>
                        </div>
                    )}
                    {doc.discount_amount > 0 && (
                        <div>
                            <span className={styles.muted}>Общая скидка: </span>
                            <span>{doc.discount_amount.toLocaleString()} ₽</span>
                        </div>
                    )}
                </Flex>
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <Flex justify="space-between" align="center">
                    <h3>Состав документа (ID: {doc.document_id})</h3>
                    {isDraft && (
                        <Button
                            variant="secondary"
                            onClick={() =>
                                openModal("addDocumentItem", {
                                    documentId: doc.document_id,
                                    docType: doc.doc_type,
                                })
                            }
                        >
                            + Добавить товар
                        </Button>
                    )}
                </Flex>

                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Артикул</th>
                            <th>Товар</th>
                            <th>Количество</th>
                            <th>Цена</th>
                            <th>Скидка</th>
                            <th>Сумма</th>
                            {isDraft && <th>Действия</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {doc.items.length === 0 ? (
                            <tr>
                                <td colSpan={isDraft ? 7 : 6} className={styles.muted}>
                                    В документе пока нет товаров
                                </td>
                            </tr>
                        ) : (
                            doc.items.map((item) => (
                                <tr key={item.document_item_id}>
                                    <td className={styles.muted}>{item.sku}</td>
                                    <td>
                                        <Link to={`/product/${item.product_id}`} className="link">
                                            {item.product_name}
                                        </Link>
                                    </td>
                                    <td>
                                        {item.quantity} {item.unit}.
                                    </td>
                                    <td>{item.price.toLocaleString()} ₽</td>
                                    <td className={styles.muted}>
                                        {item.discount > 0
                                            ? `${item.discount.toLocaleString()} ₽`
                                            : "—"}
                                    </td>
                                    <td>{item.total.toLocaleString()} ₽</td>
                                    {isDraft && (
                                        <td>
                                            <Button
                                                variant="secondary"
                                                onClick={() =>
                                                    void handleRemoveItem(
                                                        item.document_item_id,
                                                        item.product_name,
                                                    )
                                                }
                                            >
                                                Удалить
                                            </Button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                <Flex justify="flex-end">
                    <h3>Итого: {doc.total_amount.toLocaleString()} ₽</h3>
                </Flex>
            </Flex>
        </Flex>
    );
};
