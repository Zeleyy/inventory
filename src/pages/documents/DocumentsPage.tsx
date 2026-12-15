import styles from "./DocumentsPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";
import { Button, Flex, Input, Select, SpinnerLoader } from "@/shared/ui";
import {
    useDocuments,
    useDeleteDocument,
    DocumentType,
    DocumentStatus,
    type DocumentListItem,
} from "@/entities/document";
import { confirm, useModalStore } from "@/shared/lib/stores";
import { toast } from "sonner";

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

const formatDocNumber = (doc: DocumentListItem) => {
    const prefix = DOC_TYPE_LABELS[doc.doc_type]?.prefix ?? "ДОК";
    return `${prefix}-${String(doc.document_id).padStart(4, "0")}`;
};

export const DocumentsPage = () => {
    const [search, setSearch] = useState("");
    const [docType, setDocType] = useState("all");
    const [status, setStatus] = useState("all");

    const { data: documents = [], isLoading } = useDocuments();
    const { mutateAsync: deleteDocument } = useDeleteDocument();
    const openModal = useModalStore((s) => s.openModal);

    const filteredDocs = useMemo(() => {
        const query = search.trim().toLowerCase();
        return documents.filter((doc) => {
            const docNumber = formatDocNumber(doc).toLowerCase();
            const matchesSearch =
                !query ||
                docNumber.includes(query) ||
                (doc.company_name ?? "").toLowerCase().includes(query);
            const matchesType = docType === "all" || doc.doc_type === docType;
            const matchesStatus = status === "all" || doc.status === status;

            return matchesSearch && matchesType && matchesStatus;
        });
    }, [documents, search, docType, status]);

    const handleDelete = useCallback(
        async (doc: DocumentListItem) => {
            const number = formatDocNumber(doc);
            const ok = await confirm({
                title: "Удалить документ?",
                description: `Вы уверены, что хотите удалить документ ${number}?`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;

            try {
                await deleteDocument(doc.document_id);
                toast.success("Документ удалён");
            } catch (err) {
                toast.error(err instanceof Error ? err.message : "Ошибка при удалении");
            }
        },
        [deleteDocument],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Документы</h1>
                <Button onClick={() => openModal("createDocument", {})}>+ Создать документ</Button>
            </Flex>

            <Flex align="center" wrap="wrap" gap="md" className={styles.card}>
                <Input
                    placeholder="Номер документа или контрагент..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <Select
                    value={docType}
                    onChange={(val) => setDocType(String(val))}
                    options={[
                        { value: "all", label: "Все типы" },
                        { value: DocumentType.Receipt, label: "Приходные" },
                        { value: DocumentType.Issue, label: "Расходные" },
                        { value: DocumentType.Sale, label: "Реализации" },
                        { value: DocumentType.Return, label: "Возвраты" },
                        { value: DocumentType.Order, label: "Заказы поставщикам" },
                    ]}
                />

                <Select
                    value={status}
                    onChange={(val) => setStatus(String(val))}
                    options={[
                        { value: "all", label: "Все статусы" },
                        { value: DocumentStatus.Draft, label: "Черновик" },
                        { value: DocumentStatus.Posted, label: "Проведён" },
                        { value: DocumentStatus.Paid, label: "Оплачен" },
                        { value: DocumentStatus.Overdue, label: "Просрочен" },
                        { value: DocumentStatus.Cancelled, label: "Отменён" },
                    ]}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                {isLoading ? (
                    <SpinnerLoader />
                ) : (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Номер</th>
                                <th>Тип документа</th>
                                <th>Дата</th>
                                <th>Контрагент</th>
                                <th>Склад</th>
                                <th>Сумма</th>
                                <th>Статус</th>
                                <th>Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDocs.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className={styles.muted}>
                                        Документы не найдены
                                    </td>
                                </tr>
                            ) : (
                                filteredDocs.map((doc) => (
                                    <tr key={doc.document_id}>
                                        <td>
                                            <Link
                                                to={`/document/${doc.document_id}`}
                                                className="link"
                                            >
                                                {formatDocNumber(doc)}
                                            </Link>
                                        </td>
                                        <td>
                                            {DOC_TYPE_LABELS[doc.doc_type]?.label ?? doc.doc_type}
                                        </td>
                                        <td className={styles.muted}>
                                            {new Date(doc.doc_date).toLocaleDateString("ru-RU")}
                                        </td>
                                        <td>{doc.company_name || "-"}</td>
                                        <td>{doc.warehouse_name || "-"}</td>
                                        <td>{doc.total_amount.toLocaleString()} ₽</td>
                                        <td>
                                            <span
                                                className={styles.status}
                                                data-overdue={doc.status === DocumentStatus.Overdue}
                                            >
                                                {DOC_STATUS_LABELS[doc.status] ?? doc.status}
                                            </span>
                                        </td>
                                        <td>
                                            <Button
                                                variant="secondary"
                                                onClick={() => void handleDelete(doc)}
                                            >
                                                Удалить
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </Flex>
        </Flex>
    );
};
