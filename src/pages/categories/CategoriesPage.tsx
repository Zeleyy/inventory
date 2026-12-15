import styles from "./CategoriesPage.module.scss";
import { useCallback, useMemo, useState } from "react";
import { Button, Flex, Input } from "@/shared/ui";
import { useCategories, useDeleteCategory, type Category } from "@/entities/category";
import { confirm, useModalStore } from "@/shared/lib/stores";

export const CategoriesPage = () => {
    const [search, setSearch] = useState("");
    const { data: categories } = useCategories();
    const { mutate: deleteCateogry } = useDeleteCategory();
    const openModal = useModalStore((s) => s.openModal);

    const filteredCategory = useMemo(() => {
        return categories === undefined
            ? []
            : categories.filter(
                  (c) =>
                      c.category_name.toLowerCase().includes(search.trim().toLowerCase()) ||
                      c.description.toLowerCase().includes(search.trim().toLowerCase()),
              );
    }, [categories, search]);

    const deleteHandle = useCallback(
        async (category: Category) => {
            const ok = await confirm({
                title: "Удалить категорию?",
                description: `Вы уверены что хотите удалить категорию "${category.category_name}"`,
                cancelLabel: "Отменить",
                confirmLabel: "Удалить",
                variant: "danger",
            });
            if (!ok) return;
            deleteCateogry(category.category_id);
        },
        [deleteCateogry],
    );

    const updateHandle = useCallback(
        async (categoryId: number) => {
            openModal("updateCategory", { categoryId });
        },
        [openModal],
    );

    return (
        <Flex direction="column" gap="lg">
            <Flex justify="space-between" align="center" wrap="wrap" gap="md">
                <h1>Категории товаров</h1>
                <Button onClick={() => openModal("createCategory", {})}>
                    + Добавить категорию
                </Button>
            </Flex>

            <Flex align="center" gap="md" className={styles.card}>
                <Input
                    placeholder="Поиск по названию или описанию..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </Flex>

            <Flex direction="column" gap="md" className={styles.card}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Название</th>
                            <th>Описание</th>
                            <th>Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCategory.map((category) => (
                            <tr key={category.category_id}>
                                <td className={styles.muted}>{category.category_id}</td>
                                <td>{category.category_name}</td>
                                <td className={styles.muted}>{category.description || "—"}</td>
                                <td>
                                    <Flex gap="xs">
                                        <Button
                                            variant="secondary"
                                            onClick={() => void updateHandle(category.category_id)}
                                        >
                                            Изменить
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            onClick={() => void deleteHandle(category)}
                                        >
                                            Удалить
                                        </Button>
                                    </Flex>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Flex>
        </Flex>
    );
};
