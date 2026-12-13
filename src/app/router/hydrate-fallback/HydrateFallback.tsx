import { SpinnerLoader } from "@/shared/ui";

export const HydrateFallback = () => (
    <div
        style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100%" }}
    >
        <SpinnerLoader size="lg" isLoading />
    </div>
);
