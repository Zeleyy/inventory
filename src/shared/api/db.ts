import Database from "@tauri-apps/plugin-sql";

export const DB_FILE_NAME = "app.db";
const DB_CONNECTION_STRING = "sqlite:app.db";

let dbPromise: Promise<Database> | null = null;

export const getDb = () => {
    if (!dbPromise) {
        dbPromise = (async () => {
            const db = await Database.load(DB_CONNECTION_STRING);
            await db.execute("PRAGMA busy_timeout = 5000;");
            return db;
        })();
    }
    return dbPromise;
};

export const closeDb = async () => {
    if (!dbPromise) return;
    const db = await dbPromise;
    await db.close();
    dbPromise = null;
};
