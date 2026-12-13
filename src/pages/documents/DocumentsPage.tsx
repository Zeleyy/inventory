import styles from "./DocumentsPage.module.scss";
import { useState } from "react";
import { Link } from "react-router";
import { Button, Flex, Input, Select } from "@/shared/ui";

const MOCK_DOCUMENTS = [
    {
        id: 1,
        number: "ЗП-0015",
        type: "Заказ поставщику",
        date: "13.12.2026",
        counterparty: "ООО «ТехноПоставка»",
        warehouse: "Основной склад",
        amount: 160000,
        status: "В работе",
    },
    {
        id: 2,
        number: "РН-0118",
        type: "Расходная накладная",
        date: "12.12.2026",
        counterparty: "ООО «Вектор»",
        warehouse: "Основной склад",
        amount: 45000,
        status: "Просрочен",
    },
    {
        id: 3,
        number: "ПН-0042",
        type: "Приходная накладная",
        date: "10.12.2026",
        counterparty: "ИП Смирнов А.В.",
        warehouse: "Основной склад",
        amount: 24000,
        status: "Проведён",
    },
];

export const DocumentsPage = () => {
    const [search, setSearch] = useState("");
    const [docType, setDocType] = useState("all");
    const [status, setStatus] = useState("all");

    const filteredDocs = MOCK_DOCUMENTS.filter((doc) => {
        const matchesSearch =
            doc.number.toLowerCase().includes(search.toLowerCase()) ||
            doc.counterparty.toLowerCase().includes(search.toLowerCase());
        const matchesType = docType === "all" || doc.type === docType;
        const matchesStatus = status === "all" || doc.status === status;

        return matchesSearch && matchesType && matchesStatus;
    });

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Документы</h1>
                <Button>+ Создать документ</Button>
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
                        { value: "Приходная накладная", label: "Приходные" },
                        { value: "Расходная накладная", label: "Расходные" },
                        { value: "Заказ поставщику", label: "Заказы поставщикам" },
                    ]}
                />

                <Select
                    value={status}
                    onChange={(val) => setStatus(String(val))}
                    options={[
                        { value: "all", label: "Все статусы" },
                        { value: "Черновик", label: "Черновик" },
                        { value: "В работе", label: "В работе" },
                        { value: "Проведён", label: "Проведён" },
                        { value: "Просрочен", label: "Просрочен" },
                    ]}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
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
                        </tr>
                    </thead>
                    <tbody>
                        {filteredDocs.map((doc) => (
                            <tr key={doc.id}>
                                <td>
                                    <Link to={`/document/${doc.id}`}>{doc.number}</Link>
                                </td>
                                <td>{doc.type}</td>
                                <td className={styles.muted}>{doc.date}</td>
                                <td>{doc.counterparty}</td>
                                <td>{doc.warehouse}</td>
                                <td>{doc.amount.toLocaleString()} ₽</td>
                                <td>
                                    <span
                                        className={styles.status}
                                        data-overdue={doc.status === "Просрочен"}
                                    >
                                        {doc.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
