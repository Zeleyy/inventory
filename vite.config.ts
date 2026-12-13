import react from "@vitejs/plugin-react";
import { defineConfig, type UserConfig } from "vite";
import { ViteMinifyPlugin } from "vite-plugin-minify";
import process from "node:process";
import path from "path";

const host = process.env.TAURI_DEV_HOST;

export default defineConfig((): UserConfig => ({
    plugins: [react({ compiler: true }), ViteMinifyPlugin({})],

    resolve: {
        alias: [{ find: "@", replacement: path.resolve(import.meta.dirname, "./src") }],
    },

    css: {
        transformer: "lightningcss",
        preprocessorOptions: {
            scss: {
                loadPaths: [path.resolve(import.meta.dirname, "../../node_modules")],
            },
        },
    },

    build: {
        target: "esnext",
        cssMinify: "lightningcss",
        cssCodeSplit: false,
        chunkSizeWarningLimit: 1000,
        sourcemap: false,

        rolldownOptions: {
            treeshake: {
                moduleSideEffects: (id) => /\.(css|scss|sass)$/.test(id),
            },
            output: {
                strictExecutionOrder: true,
                codeSplitting: {
                    minSize: 15000,
                    groups: [
                        {
                            name: "vendor-react",
                            test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                            priority: 60,
                        },
                        {
                            name: "vendor-router",
                            test: /node_modules[\\/](react-router|@remix-run)[\\/]/,
                            priority: 50,
                        },

                        {
                            name: "vendor-data",
                            test: /node_modules[\\/](@tanstack[\\/]react-query|zustand)[\\/]/,
                            priority: 40,
                        },
                        {
                            name: "vendor-tauri",
                            test: /node_modules[\\/]@tauri-apps[\\/]/,
                            priority: 30,
                        },
                        {
                            name: "vendor-others",
                            test: /node_modules[\\/]/,
                            priority: 10,
                        },
                        {
                            name: "app-common",
                            test: /([\\/]src[\\/](shared|entities|features)[\\/]|[\\/]packages[\\/])/,
                            minShareCount: 2,
                            minSize: 0,
                            priority: 5,
                        },
                    ],
                },
            },
        },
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
