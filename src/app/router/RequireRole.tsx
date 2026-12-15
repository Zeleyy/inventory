import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { type Role, useAuthStore } from "@/entities/auth";

export const RequireRole = ({ roles, children }: { roles: Role[]; children: ReactNode }) => {
    const user = useAuthStore((s) => s.user);
    if (!user) return <Navigate to="/auth/login" replace />;

    const hasAccess = roles.length === 0 || (user.roles ?? []).some((role) => roles.includes(role));

    if (!hasAccess) return <Navigate to="/" replace />;
    return <>{children}</>;
};
