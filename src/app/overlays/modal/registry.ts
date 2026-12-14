import { lazy, type ComponentType } from "react";
import type { ModalComponentProps, ModalName } from "@/shared/lib/stores";

type Registry = { [K in ModalName]: ComponentType<ModalComponentProps<K>> };

export const modalRegistry: Registry = {
    createMovement: lazy(() => import("@/features/movement/ui/create-movement-modal")),
    createCategory: lazy(() => import("@/features/category/ui/create-category-modal")),
    updateCategory: lazy(() => import("@/features/category/ui/update-category-modal")),
    createWarehouse: lazy(() => import("@/features/warehouse/ui/create-warehouse-modal")),
    updateWarehouse: lazy(() => import("@/features/warehouse/ui/update-warehouse-modal")),
    createSupplier: lazy(() => import("@/features/supplier/ui/create-supplier-modal")),
    updateSupplier: lazy(() => import("@/features/supplier/ui/update-supplier-modal")),
    createProduct: lazy(() => import("@/features/product/ui/create-product-modal")),
    updateProduct: lazy(() => import("@/features/product/ui/update-product-modal")),
    createUser: lazy(() => import("@/features/user/ui/create-user-modal")),
    updateUser: lazy(() => import("@/features/user/ui/update-user-modal")),
    createCustomer: lazy(() => import("@/features/customer/ui/create-customer-modal")),
    updateCustomer: lazy(() => import("@/features/customer/ui/update-customer-modal")),
    logDetails: lazy(() => import("@/features/log/ui/log-detail-modal")),
    createDocument: lazy(() => import("@/features/document/ui/create-document-modal")),
    updateDocument: lazy(() => import("@/features/document/ui/update-document-modal")),
    addDocumentItem: lazy(() => import("@/features/document/ui/add-document-item-modal")),
    notificationRule: lazy(() => import("@/features/notification/ui/notification-rule-modal")),
};
