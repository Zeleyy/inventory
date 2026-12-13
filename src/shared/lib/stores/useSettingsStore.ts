import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { tauriStorage } from "../storage";

export const Theme = {
    dark: "dark",
    light: "light",
} as const;
export type Theme = (typeof Theme)[keyof typeof Theme];

interface SettingsState {
    theme?: Theme;

    _hasHydrated: boolean;

    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;

    setHasHydrated: (hasHydrated: boolean) => void;
}

type PersistedSettings = Pick<SettingsState, "theme">;

export const useSettingsStore = create<SettingsState>()(
    persist<SettingsState, [], [], PersistedSettings>(
        (set, get) => ({
            theme: undefined,

            _hasHydrated: false,

            toggleTheme: () => {
                const nextTheme = get().theme === Theme.dark ? Theme.light : Theme.dark;
                get().setTheme(nextTheme);
            },
            setTheme: (theme) => {
                document.documentElement.setAttribute("data-theme", theme);
                set({ theme });
            },

            setHasHydrated: (hasHydrated) => set({ _hasHydrated: hasHydrated }),
        }),
        {
            name: "settings",
            partialize: (state) => ({
                theme: state.theme,
            }),
            storage: createJSONStorage(() => tauriStorage),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated(true);
            },
        },
    ),
);
