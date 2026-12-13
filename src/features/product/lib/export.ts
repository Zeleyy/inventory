import { getDb } from "@/shared/api";
import { saveJsonWithDialog } from "@/shared/lib/utils";

export interface PriceListItem {
    sku: string;
    product_name: string;
    category_name: string | null;
    sale_price: number;
    total_quantity: number;
}

export const exportPriceListJson = async (): Promise<boolean> => {
    const db = await getDb();
    const items = await db.select<PriceListItem[]>(`
        SELECT
          p.sku,
          p.product_name,
          c.category_name,
          p.sale_price,
          COALESCE(SUM(s.quantity), 0) AS total_quantity
        FROM products p
        LEFT JOIN categories c ON c.category_id = p.category_id
        LEFT JOIN stocks s ON s.product_id = p.product_id
        GROUP BY p.product_id, p.sku, p.product_name, c.category_name, p.sale_price
        ORDER BY p.sku
    `);

    return saveJsonWithDialog("price-list.json", {
        exported_at: new Date().toISOString(),
        items,
    });
};
