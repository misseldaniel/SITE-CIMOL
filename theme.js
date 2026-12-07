(function () {
    const storageKey = "loja-cimol-theme";
    let initialTheme = "light";

    try {
        initialTheme = localStorage.getItem(storageKey) === "dark" ? "dark" : "light";
    } catch (error) {
        console.error("Não foi possível carregar a preferência de tema.", error);
    }

    document.documentElement.dataset.theme = initialTheme;

    document.addEventListener("DOMContentLoaded", () => {
        const toggle = document.querySelector(".theme-toggle");
        if (!toggle) return;

        const icon = toggle.querySelector("span");
        const renderTheme = (theme) => {
            const isDark = theme === "dark";
            document.documentElement.dataset.theme = theme;
            toggle.setAttribute("aria-label", `Ativar modo ${isDark ? "claro" : "escuro"}`);
            toggle.setAttribute("aria-pressed", String(isDark));
            icon.textContent = isDark ? "☀" : "☾";
        };

        renderTheme(initialTheme);
        toggle.addEventListener("click", () => {
            const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
            renderTheme(nextTheme);

            try {
                localStorage.setItem(storageKey, nextTheme);
            } catch (error) {
                console.error("Não foi possível salvar a preferência de tema.", error);
            }
        });
    });
}());
