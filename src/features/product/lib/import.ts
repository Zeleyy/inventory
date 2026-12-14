import { open } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { getDb } from "@/shared/api/db";

interface ImportProductRow {
    sku: string;
    name: string;
    category_name: string;
    supplier_name: string;
    purchase_price: number | null;
    sale_price: number;
    initial_quantity: number;
}

export interface ImportReport {
    added: number;
    updated: number;
    errors: string[];
    cancelled?: boolean;
}

// Разбор одной строки CSV с учётом кавычек
const splitCsvLine = (line: string, delimiter: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            if (inQuotes && line[i + 1] === '"') {
                current += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === delimiter && !inQuotes) {
            result.push(current.trim());
            current = "";
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    return result;
};

const parseCsv = (content: string): Record<string, string>[] => {
    const clean = content.replace(/^\uFEFF/, "").trim();
    const lines = clean.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length < 2) return [];

    // Считаем, чего больше в первой строке: ";" или ","
    const semicolons = (lines[0].match(/;/g) || []).length;
    const commas = (lines[0].match(/,/g) || []).length;
    const delimiter = semicolons >= commas ? ";" : ",";

    const headers = splitCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());

    return lines.slice(1).map((line) => {
        const values = splitCsvLine(line, delimiter);
        const record: Record<string, string> = {};
        headers.forEach((header, idx) => {
            record[header] = values[idx] ?? "";
        });
        return record;
    });
};

const parseJson = (content: string): Record<string, unknown>[] => {
    const parsed = JSON.parse(content.replace(/^\uFEFF/, ""));
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.items)) return parsed.items;
    throw new Error("Неверная структура JSON: ожидается массив или объект с полем items");
};

const isBlank = (v: unknown): boolean =>
    v === undefined || v === null || (typeof v === "string" && v.trim() === "");

const parseNumber = (v: unknown): number => {
    if (typeof v === "number") return v;
    // Заменяем запятую в дробных числах (например "499,90" из русского Excel) на точку
    return Number(
        String(v ?? "")
            .replace(/\s+/g, "")
            .replace(",", "."),
    );
};

const validateRows = (rawRows: Record<string, unknown>[]) => {
    const validRows: ImportProductRow[] = [];
    const errors: string[] = [];
    const seenSkus = new Set<string>();

    if (rawRows.length === 0) {
        errors.push("Файл пуст или не содержит строк с данными");
        return { validRows, errors };
    }

    rawRows.forEach((raw, index) => {
        // Приводим все ключи объекта к нижнему регистру для надёжного поиска
        const row: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(raw)) {
            row[k.trim().toLowerCase()] = v;
        }

        const rowNum = index + 1;
        const sku = String(row.sku ?? row["артикул"] ?? "").trim();
        const name = String(row.name ?? row.product_name ?? row["название"] ?? "").trim();
        const category_name = String(row.category_name ?? row["категория"] ?? "").trim();
        const supplier_name = String(row.supplier_name ?? row["поставщик"] ?? "").trim();

        const sale_price = parseNumber(row.sale_price ?? row["цена продажи"]);
        const rawQty = row.initial_quantity ?? row["общий остаток"];
        const initial_quantity = isBlank(rawQty) ? 0 : parseNumber(rawQty);

        const rawPurchase = row.purchase_price ?? row["цена закупа"];
        const hasPurchasePrice = !isBlank(rawPurchase);
        const purchase_price = hasPurchasePrice ? parseNumber(rawPurchase) : null;

        if (!sku) errors.push(`Строка ${rowNum}: не указан артикул (sku)`);
        if (sku && seenSkus.has(sku)) {
            errors.push(`Строка ${rowNum}: дубликат артикула "${sku}" в файле`);
        }
        if (sku) seenSkus.add(sku);

        if (!name) errors.push(`Строка ${rowNum}: не указано название товара (name)`);

        if (hasPurchasePrice && (!Number.isFinite(purchase_price!) || purchase_price! <= 0)) {
            errors.push(`Строка ${rowNum}: цена закупа должна быть больше 0`);
        }
        if (!Number.isFinite(sale_price) || sale_price <= 0) {
            errors.push(`Строка ${rowNum}: цена продажи должна быть больше 0`);
        }
        if (!Number.isFinite(initial_quantity) || initial_quantity < 0) {
            errors.push(`Строка ${rowNum}: начальный остаток не может быть отрицательным`);
        }

        validRows.push({
            sku,
            name,
            category_name,
            supplier_name,
            purchase_price,
            sale_price,
            initial_quantity,
        });
    });

    return { validRows, errors };
};

const getErrorMessage = (err: unknown): string => {
    if (err instanceof Error) return err.message;
    if (typeof err === "string") return err;
    return JSON.stringify(err);
};

export const importProductsWithDialog = async (): Promise<ImportReport> => {
    const filePath = await open({
        multiple: false,
        title: "Выберите файл для импорта товаров",
        filters: [{ name: "CSV или JSON", extensions: ["csv", "json"] }],
    });

    if (!filePath || typeof filePath !== "string") {
        return { added: 0, updated: 0, errors: [], cancelled: true };
    }

    let rawRows: Record<string, unknown>[] = [];
    try {
        const content = await readTextFile(filePath);
        rawRows = filePath.toLowerCase().endsWith(".json") ? parseJson(content) : parseCsv(content);
    } catch (err) {
        return {
            added: 0,
            updated: 0,
            errors: [`Ошибка чтения файла: ${getErrorMessage(err)}`],
        };
    }

    const { validRows, errors } = validateRows(rawRows);
    if (errors.length > 0) {
        return { added: 0, updated: 0, errors };
    }

    const db = await getDb();
    let added = 0;
    let updated = 0;

    try {
        const warehouses = await db.select<{ warehouse_id: number }[]>(
            "SELECT warehouse_id FROM warehouses ORDER BY warehouse_id ASC LIMIT 1",
        );
        const defaultWarehouseId = warehouses[0]?.warehouse_id ?? null;

        for (const row of validRows) {
            let categoryId: number | null = null;
            if (row.category_name) {
                const existingCat = await db.select<{ category_id: number }[]>(
                    "SELECT category_id FROM categories WHERE category_name = $1 LIMIT 1",
                    [row.category_name],
                );
                if (existingCat[0]) {
                    categoryId = existingCat[0].category_id;
                } else {
                    const res = await db.execute(
                        "INSERT INTO categories (category_name) VALUES ($1)",
                        [row.category_name],
                    );
                    categoryId = res.lastInsertId ?? null;
                }
            }

            let supplierId: number | null = null;
            if (row.supplier_name) {
                const existingSup = await db.select<{ supplier_id: number }[]>(
                    "SELECT supplier_id FROM suppliers WHERE company_name = $1 LIMIT 1",
                    [row.supplier_name],
                );
                if (existingSup[0]) {
                    supplierId = existingSup[0].supplier_id;
                } else {
                    const res = await db.execute(
                        "INSERT INTO suppliers (company_name) VALUES ($1)",
                        [row.supplier_name],
                    );
                    supplierId = res.lastInsertId ?? null;
                }
            }

            const existingProduct = await db.select<{ product_id: number }[]>(
                "SELECT product_id FROM products WHERE sku = $1 LIMIT 1",
                [row.sku],
            );

            if (existingProduct[0]) {
                await db.execute(
                    `UPDATE products
                     SET product_name = $1,
                         sale_price = $2,
                         purchase_price = COALESCE($3, purchase_price)
                     WHERE product_id = $4`,
                    [row.name, row.sale_price, row.purchase_price, existingProduct[0].product_id],
                );
                updated += 1;
            } else {
                const insertProd = await db.execute(
                    `INSERT INTO products (sku, product_name, category_id, supplier_id, purchase_price, sale_price)
                     VALUES ($1, $2, $3, $4, $5, $6)`,
                    [
                        row.sku,
                        row.name,
                        categoryId,
                        supplierId,
                        row.purchase_price ?? 0,
                        row.sale_price,
                    ],
                );

                if (insertProd.lastInsertId && defaultWarehouseId && row.initial_quantity > 0) {
                    await db.execute(
                        `INSERT INTO stocks (product_id, warehouse_id, quantity)
                         VALUES ($1, $2, $3)`,
                        [insertProd.lastInsertId, defaultWarehouseId, row.initial_quantity],
                    );
                }
                added += 1;
            }
        }

        return { added, updated, errors: [] };
    } catch (err) {
        return {
            added,
            updated,
            errors: [`Ошибка при сохранении в БД: ${getErrorMessage(err)}`],
        };
    }
};
