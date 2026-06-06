import {
    renderChart,
    renderCategoryChart
} from "./charts.js";

const THEME_KEY =
    "fincontrol_theme";

export function initializeTheme() {
    const savedTheme =
        localStorage.getItem(
            THEME_KEY
        );

    const theme =
        savedTheme || "light";

    document.documentElement
        .setAttribute(
            "data-theme",
            theme
        );

    updateButtonText(theme);

    renderChart();
    renderCategoryChart();
}

export function toggleTheme() {
    const currentTheme =
        document.documentElement
            .getAttribute(
                "data-theme"
            );

    const newTheme =
        currentTheme === "dark"
            ? "light"
            : "dark";

    document.documentElement
        .setAttribute(
            "data-theme",
            newTheme
        );

    localStorage.setItem(
        THEME_KEY,
        newTheme
    );

    updateButtonText(newTheme);

    renderChart();
    renderCategoryChart();
}

function updateButtonText(theme) {
    const button =
        document.getElementById(
            "theme-toggle"
        );

    if (!button) {
        return;
    }

    button.textContent =
        theme === "dark"
            ? "☀️ Modo Claro"
            : "🌙 Modo Escuro";
}