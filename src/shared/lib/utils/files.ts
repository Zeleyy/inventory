import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";

export const saveJsonWithDialog = async (
    defaultName: string,
    payload: unknown,
): Promise<boolean> => {
    const filePath = await save({
        defaultPath: defaultName,
        filters: [{ name: "JSON", extensions: ["json"] }],
    });

    if (!filePath) return false;

    await writeTextFile(filePath, JSON.stringify(payload, null, 2));
    return true;
};
