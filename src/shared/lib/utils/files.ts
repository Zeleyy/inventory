import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";

type CsvPrimitive = string | number | boolean | null | undefined;

interface ExportOptions<T extends object> {
    defaultName: string;
    rows: T[];
    jsonPayload?: unknown;
    csvHeaders?: Partial<Record<keyof T, string>>;
    csvDelimiter?: string;
}

const escapeCsvValue = (value: unknown, delimiter: string): string => {
    if (value === null || value === undefined) return "";
    const str = String(value);

    if (str.includes(delimiter) || str.includes('"') || str.includes("\n") || str.includes("\r")) {
        return `"${str.replace(/"/g, '""')}"`;
    }

    return str;
};

const toCsv = <T extends object>(
    rows: T[],
    headers?: Partial<Record<keyof T, string>>,
    delimiter = ";",
): string => {
    if (rows.length === 0) return "\uFEFF";

    const keys = (headers ? Object.keys(headers) : Object.keys(rows[0])) as (keyof T)[];

    const headerLine = keys
        .map((key) => escapeCsvValue(headers?.[key] ?? String(key), delimiter))
        .join(delimiter);

    const dataLines = rows.map((row) =>
        keys.map((key) => escapeCsvValue(row[key] as CsvPrimitive, delimiter)).join(delimiter),
    );

    return "\uFEFF" + [headerLine, ...dataLines].join("\r\n");
};

export const saveDataWithDialog = async <T extends object>({
    defaultName,
    rows,
    jsonPayload,
    csvHeaders,
    csvDelimiter = ";",
}: ExportOptions<T>): Promise<"json" | "csv" | null> => {
    const baseName = defaultName.replace(/\.(json|csv)$/i, "");

    const filePath = await save({
        defaultPath: baseName,
        filters: [
            { name: "JSON", extensions: ["json"] },
            { name: "CSV (Excel)", extensions: ["csv"] },
        ],
    });

    if (!filePath) return null;

    if (filePath.toLowerCase().endsWith(".csv")) {
        const csvContent = toCsv(rows, csvHeaders, csvDelimiter);
        await writeTextFile(filePath, csvContent);
        return "csv";
    }

    await writeTextFile(filePath, JSON.stringify(jsonPayload ?? rows, null, 2));
    return "json";
};
