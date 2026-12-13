import { getDb } from "@/shared/api";
import { saveJsonWithDialog } from "@/shared/lib/utils";

export interface MovementExportItem {
    stock_movement_id: number;
    sku: string;
    product_name: string;
    warehouse_name: string;
    supplier_name: string | null;
    operation_type: "receipt" | "issue" | "transfer" | "writeoff" | "inventory";
    quantity: number;
    movement_date: string;
    document_number: string | null;
    reason: string | null;
}

export const exportWeeklyMovementsJson = async (): Promise<boolean> => {
    const db = await getDb();
    const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const items = await db.select<MovementExportItem[]>(
        `
            SELECT
              m.stock_movement_id,
              p.sku,
              p.product_name,
              w.warehouse_name,
              sup.company_name AS supplier_name,
              m.operation_type,
              m.quantity,
              strftime('%Y-%m-%dT%H:%M:%fZ', m.movement_date / 1000.0, 'unixepoch') AS movement_date,
              m.document_number,
              m.reason
            FROM stock_movements m
            JOIN products p ON p.product_id = m.product_id
            JOIN warehouses w ON w.warehouse_id = m.warehouse_id
            LEFT JOIN suppliers sup ON sup.supplier_id = m.supplier_id
            WHERE m.movement_date >= $1
            ORDER BY m.movement_date DESC
        `,
        [weekAgoMs],
    );

    return saveJsonWithDialog("movements-last-7-days.json", {
        exported_at: new Date().toISOString(),
        period_days: 7,
        items,
    });
};
