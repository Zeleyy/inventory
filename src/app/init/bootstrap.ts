import { getCurrentWindow } from "@tauri-apps/api/window";
import { Theme, useSettingsStore } from "@/shared/lib/stores";

const waitForHydration = () =>
    new Promise<void>((resolve) => {
        if (useSettingsStore.getState()._hasHydrated) {
            resolve();
            return;
        }
        const unsub = useSettingsStore.subscribe((state) => {
            if (state._hasHydrated) {
                unsub();
                resolve();
            }
        });
    });

const resolveTheme = async (): Promise<Theme> => {
    try {
        const sysTheme = await getCurrentWindow().theme();
        return sysTheme === Theme.dark ? Theme.dark : Theme.light;
    } catch {
        return Theme.dark;
    }
};

export const bootstrapApp = async (): Promise<void> => {
    await Promise.all([waitForHydration()]);

    const store = useSettingsStore.getState();

    let theme = store.theme;
    if (!theme) {
        theme = await resolveTheme();
        store.setTheme(theme);
    } else {
        document.documentElement.setAttribute("data-theme", theme);
    }
};
