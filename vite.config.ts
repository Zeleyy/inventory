import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import process from "node:process";
import path from "path";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig(() => ({
    plugins: [react({ compiler: true })],

    resolve: {
        alias: [{ find: "@", replacement: path.resolve(import.meta.dirname, "./src") }],
    },

    clearScreen: false,
    server: {
        port: 1420,
        strictPort: true,
        host: host || false,
        hmr: host
            ? {
                  protocol: "ws",
                  host,
                  port: 1421,
              }
            : undefined,
        watch: {
            ignored: ["**/src-tauri/**"],
        },
    },
}));
