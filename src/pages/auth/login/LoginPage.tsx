import { useAuthStore } from "@/entities/auth";
import { AuthForm } from "@/features/auth";
import { Button, InputLabel } from "@/shared/ui";
import { useCallback, useState } from "react";
import { useNavigate } from "react-router";

export const LoginPage = () => {
    const navigate = useNavigate();
    const user = useAuthStore((s) => s.user);
    const login = useAuthStore((s) => s.login);
    const error = useAuthStore((s) => s.error);
    const clearError = useAuthStore((s) => s.clearError);

    const [values, setValues] = useState({
        login: "",
        password: "",
    });

    const handleChange =
        (name: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
            if (error) clearError();
            setValues((d) => ({ ...d, [name]: e.target.value }));
        };

    const handleSubmit = useCallback(async () => {
        if (user !== null) return;

        try {
            await login(values.login, values.password);
            void navigate("/", { replace: true });
        } catch {}
    }, [user, login, values.login, values.password, navigate]);

    return (
        <AuthForm
            title={"Вход"}
            actions={<Button>Войти</Button>}
            error={error}
            onSubmit={() => void handleSubmit()}
        >
            <InputLabel
                label={"Логин"}
                placeholder="Логин"
                value={values.login}
                onChange={handleChange("login")}
            />
            <InputLabel
                label={"Пароль"}
                placeholder="Пароль"
                type="password"
                value={values.password}
                onChange={handleChange("password")}
            />
        </AuthForm>
    );
};
