import { useSyncExternalStore } from "react";

const KEY = "pg_theme_v2";
const EVENT = "pg-theme";

export function getTheme() {
    if (typeof document === "undefined") return "light";
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

window.addEventListener?.("storage", (e) => {
    if (e.key === KEY && (e.newValue === "dark" || e.newValue === "light")) {
        document.documentElement.dataset.theme = e.newValue;
        document.documentElement.style.colorScheme = e.newValue;
        window.dispatchEvent(new Event(EVENT));
    }
});

export function setTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    const root = document.documentElement;
    root.dataset.theme = t;
    root.style.colorScheme = t;
    try {
        localStorage.setItem(KEY, t);
        localStorage.removeItem("pg_theme");
    } catch {
    }
    try {
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0A1224" : "#101D3A");
    } catch {
    }
    window.dispatchEvent(new Event(EVENT));
}

// Switches theme instantly: no circular reveal or colour fade.
export function toggleTheme() {
    setTheme(getTheme() === "dark" ? "light" : "dark");
}

function subscribe(cb) {
    window.addEventListener(EVENT, cb);
    return () => window.removeEventListener(EVENT, cb);
}

export function useTheme() {
    return useSyncExternalStore(subscribe, getTheme, () => "light");
}

export const THEME_EVENT = EVENT;
