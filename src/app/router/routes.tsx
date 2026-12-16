import { redirect, type RouteObject } from "react-router";
import { HydrateFallback } from "./hydrate-fallback";
import { RequireRole } from "./RequireRole";
import { AdminLayout, AuthLayout, MainLayout } from "../layouts";
import { Role } from "@/entities/auth";

const page = (loader: () => Promise<Record<string, unknown>>, name: string) => ({
    lazy: async () => {
        const mod = await loader();
        const Component = (mod[name] ?? mod.default) as React.ComponentType;
        if (!Component) throw new Error(`Route component "${name}" not found`);
        return { Component };
    },
});

export const routes: RouteObject[] = [
    {
        path: "/auth",
        element: <AuthLayout />,
        HydrateFallback,
        children: [
            { index: true, loader: () => redirect("login") },
            { path: "login", ...page(() => import("@/pages/auth/login"), "LoginPage") },
        ],
    },

    {
        path: "/admin",
        element: (
            <RequireRole roles={[Role.Admin, Role.Auditor]}>
                <AdminLayout />
            </RequireRole>
        ),
        HydrateFallback,
        children: [
            { index: true, loader: () => redirect("logs") },

            { path: "users", ...page(() => import("@/pages/admin/users"), "UsersPage") },

            { path: "backups", ...page(() => import("@/pages/admin/backups"), "BackupsPage") },

            {
                path: "notifications",
                ...page(() => import("@/pages/admin/notifications"), "NotificationsPage"),
            },

            { path: "logs", ...page(() => import("@/pages/admin/logs"), "LogsPage") },
        ],
    },

    {
        path: "/",
        element: (
            <RequireRole roles={[]}>
                <MainLayout />
            </RequireRole>
        ),
        HydrateFallback,
        children: [
            { index: true, loader: () => redirect("dashboard") },

            { path: "dashboard", ...page(() => import("@/pages/dashboard"), "DashboardPage") },

            { path: "products", ...page(() => import("@/pages/products"), "ProductsPage") },
            {
                path: "product/:productId",
                ...page(() => import("@/pages/product"), "ProductPage"),
                loader: ({ params }) => {
                    const productId = Number(params.productId);

                    if (!Number.isInteger(productId) || productId <= 0) {
                        throw new Response("Некорректный ID товара", { status: 400 });
                    }

                    return { productId };
                },
            },

            { path: "categories", ...page(() => import("@/pages/categories"), "CategoriesPage") },
            { path: "suppliers", ...page(() => import("@/pages/suppliers"), "SuppliersPage") },
            { path: "customers", ...page(() => import("@/pages/customers"), "CustomersPage") },
            { path: "warehouses", ...page(() => import("@/pages/warehouses"), "WarehousesPage") },

            { path: "stocks", ...page(() => import("@/pages/stocks"), "StocksPage") },
            { path: "movements", ...page(() => import("@/pages/movements"), "MovementsPage") },

            { path: "documents", ...page(() => import("@/pages/documents"), "DocumentsPage") },
            {
                path: "document/:documentId",
                ...page(() => import("@/pages/document"), "DocumentPage"),
                loader: ({ params }) => {
                    const documentId = Number(params.documentId);

                    if (!Number.isInteger(documentId) || documentId <= 0) {
                        throw new Response("Некорректный ID документа", { status: 400 });
                    }

                    return { documentId };
                },
            },

            {
                path: "procurement",
                ...page(() => import("@/pages/procurement"), "ProcurementPage"),
            },

            { path: "reports", ...page(() => import("@/pages/reports"), "ReportsPage") },

            { path: "barcode", ...page(() => import("@/pages/barcode"), "BarcodePage") },

            { path: "*", ...page(() => import("@/pages/not-found"), "NotFoundPage") },
        ],
    },
];
