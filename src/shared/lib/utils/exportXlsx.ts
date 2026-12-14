import writeXlsxFile, { mapObjectsToDataRows, type Column } from "write-excel-file/browser";
import { save } from "@tauri-apps/plugin-dialog";
import { writeFile } from "@tauri-apps/plugin-fs";

export const exportObjectsToXlsx = async <T>(
    defaultFileName: string,
    objects: T[],
    columns: Column<T>[],
): Promise<boolean> => {
    const filePath = await save({
        defaultPath: defaultFileName.endsWith(".xlsx")
            ? defaultFileName
            : `${defaultFileName}.xlsx`,
        filters: [{ name: "Excel", extensions: ["xlsx"] }],
    });

    if (!filePath) return false;

    const sheetData = mapObjectsToDataRows(objects, columns);
    const blob = writeXlsxFile(sheetData, { columns });

    const buffer = await blob.toArrayBuffer();
    await writeFile(filePath, new Uint8Array(buffer));
    return true;
};
