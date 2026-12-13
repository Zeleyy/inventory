import { Link } from "react-router";
import { EmptyState } from "@/shared/ui";

export function NotFoundPage() {
    return (
        <EmptyState
            title={"Страница не найдена"}
            action={
                <Link to="/" replace>
                    На главную
                </Link>
            }
        />
    );
}
