import { useQuery } from "@tanstack/react-query";
import { movementsKeys } from "../api";
import type { Movement, MovementType } from "./types";
import { getDb } from "@/shared/api";

export interface MovementFilters {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    warehouseId?: number;
    operation?: MovementType;
    productId?: number;
}

export const useMovements = (filters: MovementFilters) => {
    return useQuery({
        queryKey: movementsKeys.filtered(filters),
        queryFn: async () => {
            const db = await getDb();

            const conditions: string[] = [];
            const params: (string | number)[] = [];

            const addParam = (value: string | number) => {
                params.push(value);
                return `$${params.length}`;
            };

            const search = filters.search?.trim();
            if (search) {
                const placeholder = addParam(`%${search}%`);
                conditions.push(
                    `(p.product_name LIKE ${placeholder} OR p.sku LIKE ${placeholder} OR m.document_number LIKE ${placeholder})`,
                );
            }

            if (filters.dateFrom) {
                const dateFromMs = new Date(`${filters.dateFrom}T00:00:00`).getTime();
                if (!Number.isNaN(dateFromMs)) {
                    conditions.push(`m.movement_date >= ${addParam(dateFromMs)}`);
                }
            }

            if (filters.dateTo) {
                const dateToMs = new Date(`${filters.dateTo}T23:59:59.999`).getTime();
                if (!Number.isNaN(dateToMs)) {
                    conditions.push(`m.movement_date <= ${addParam(dateToMs)}`);
                }
            }

            if (filters.warehouseId != null) {
                conditions.push(`m.warehouse_id = ${addParam(filters.warehouseId)}`);
            }

            if (filters.operation) {
                conditions.push(`m.operation_type = ${addParam(filters.operation)}`);
            }

            if (filters.productId) {
                conditions.push(`m.product_id = ${addParam(filters.productId)}`);
            }

            const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

            return await db.select<Movement[]>(
                `
                    SELECT
                      m.stock_movement_id,
                      p.sku,
                      p.product_id,
                      p.product_name,
                      w.warehouse_name,
                      sup.company_name AS supplier_name,
                      m.operation_type,
                      m.quantity,
                      strftime('%Y-%m-%dT%H:%M:%fZ', m.movement_date / 1000.0, 'unixepoch') AS movement_date,
                      m.document_id,
                      m.document_number,
                      m.reason
                    FROM stock_movements m
                    JOIN products p ON p.product_id = m.product_id
                    JOIN warehouses w ON w.warehouse_id = m.warehouse_id
                    LEFT JOIN suppliers sup ON sup.supplier_id = m.supplier_id
                    ${whereClause}
                    ORDER BY m.movement_date DESC
                `,
                params,
            );
        },
    });
};
