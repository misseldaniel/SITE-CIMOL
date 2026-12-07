(function () {
    const categoryDropdown = document.querySelector(".category-dropdown");
    if (!categoryDropdown) return;

    const categoryDropdownToggle = categoryDropdown.querySelector(".category-dropdown-toggle");

    for (const link of categoryDropdown.querySelectorAll("a")) {
        link.addEventListener("click", () => {
            categoryDropdown.open = false;
        });
    }

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        categoryDropdown.addEventListener("mouseenter", () => {
            categoryDropdown.open = true;
        });
        categoryDropdown.addEventListener("mouseleave", () => {
            if (!categoryDropdown.contains(document.activeElement)) categoryDropdown.open = false;
        });
        categoryDropdownToggle.addEventListener("click", (event) => {
            if (event.detail > 0) {
                event.preventDefault();
                categoryDropdown.open = true;
            }
        });
    }

    categoryDropdown.addEventListener("focusout", (event) => {
        if (!categoryDropdown.contains(event.relatedTarget)) categoryDropdown.open = false;
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && categoryDropdown.open) {
            categoryDropdown.open = false;
            categoryDropdownToggle.focus();
        }
    });
}());
