import { Flex } from "@/shared/ui";
import { Outlet } from "react-router";

export const AuthLayout = () => {
    return (
        <>
            <Flex align="center" justify="center" style={{ height: "100%" }}>
                <Outlet />
            </Flex>
        </>
    );
};
