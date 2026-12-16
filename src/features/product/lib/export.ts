import { getDb } from "@/shared/api/db";
import { saveDataWithDialog } from "@/shared/lib/utils";

export interface PriceListItem {
    sku: string;
    product_name: string;
    category_name: string | null;
    sale_price: number;
    supplier_name: string | null;
    total_quantity: number;
}

export const exportPriceList = async () => {
    const db = await getDb();
    const items = await db.select<PriceListItem[]>(`
        SELECT
          p.sku,
          p.product_name,
          c.category_name,
          sp.company_name AS supplier_name,
          p.sale_price,
          COALESCE(SUM(s.quantity), 0) AS total_quantity
        FROM products p
        LEFT JOIN categories c ON c.category_id = p.category_id
        LEFT JOIN stocks s ON s.product_id = p.product_id
        LEFT JOIN suppliers sp ON sp.supplier_id = p.supplier_id
        GROUP BY p.product_id, p.sku, p.product_name, c.category_name, sp.company_name, p.sale_price
        ORDER BY p.sku
    `);

    return saveDataWithDialog({
        defaultName: `price-list-${new Date().toISOString().slice(0, 10)}`,
        rows: items,
        jsonPayload: {
            exported_at: new Date().toISOString(),
            items,
        },
        csvHeaders: {
            sku: "Артикул",
            product_name: "Название",
            category_name: "Категория",
            sale_price: "Цена продажи",
            supplier_name: "Поставщик",
            total_quantity: "Общий остаток",
        },
    });
};
