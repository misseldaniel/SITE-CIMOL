const productCards = [...document.querySelectorAll(".product-card")];
const categoryLinks = [...document.querySelectorAll(".category-nav [data-category]")];
const searchForm = document.querySelector(".search");
const searchInput = document.querySelector("#search-input");
const priceFilter = document.querySelector(".price-filter");
const cartButton = document.querySelector(".cart-button");
const cartCount = document.querySelector(".cart-count");
const emptyMessage = document.querySelector(".empty-message");
const toast = document.querySelector(".toast");
const cartOverlay = document.querySelector(".cart-overlay");
const cartDrawer = document.querySelector(".cart-drawer");
const cartClose = document.querySelector(".cart-close");
const cartContinue = document.querySelector(".cart-continue");
const cartItems = document.querySelector(".cart-items");
const cartEmpty = document.querySelector(".cart-empty");
const cartFooter = document.querySelector(".cart-footer");
const cartTotal = document.querySelector(".cart-total strong");
const checkoutButton = document.querySelector(".checkout-button");
const customerAccount = document.querySelector(".customer-account");
const customerGreeting = document.querySelector(".customer-greeting");
const categoryDropdownToggle = document.querySelector(".category-dropdown-toggle");
const hero = document.querySelector(".hero");
const heroSlides = [...document.querySelectorAll(".hero-slide")];
const heroDots = [...document.querySelectorAll(".hero-dot")];
const heroPrevious = document.querySelector(".hero-previous");
const heroNext = document.querySelector(".hero-next");
const heroPause = document.querySelector(".hero-pause");
const heroIndex = document.querySelector(".hero-index");

let activeCategory = "todos";
let minimumPrice = null;
let maximumPrice = null;
let toastTimer;
let activeHeroIndex = 0;
let heroTimer;
let heroUserPaused = false;
let heroHovered = false;
let heroHasFocus = false;
const cart = new Map();
const cartStorageKey = "loja-cimol-cart";
const customerStorageKey = "loja-cimol-customer";

function canAutoAdvanceHero() {
    return !heroUserPaused && !heroHovered && !heroHasFocus &&
        !document.hidden;
}

function scheduleHeroAdvance() {
    clearTimeout(heroTimer);
    heroTimer = setTimeout(() => {
        if (canAutoAdvanceHero()) {
            showHeroSlide(activeHeroIndex + 1);
        } else {
            scheduleHeroAdvance();
        }
    }, 5000);
}

function showHeroSlide(index) {
    activeHeroIndex = (index + heroSlides.length) % heroSlides.length;
    for (const [slideIndex, slide] of heroSlides.entries()) {
        const isActive = slideIndex === activeHeroIndex;
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
        heroDots[slideIndex].classList.toggle("is-active", isActive);
        if (isActive) {
            heroDots[slideIndex].setAttribute("aria-current", "true");
        } else {
            heroDots[slideIndex].removeAttribute("aria-current");
        }
    }

    heroIndex.textContent = `${String(activeHeroIndex + 1).padStart(2, "0")} / ${String(heroSlides.length).padStart(2, "0")}`;
    scheduleHeroAdvance();
}

heroPrevious.addEventListener("click", () => showHeroSlide(activeHeroIndex - 1));
heroNext.addEventListener("click", () => showHeroSlide(activeHeroIndex + 1));
for (const [index, dot] of heroDots.entries()) {
    dot.addEventListener("click", () => showHeroSlide(index));
}

heroPause.addEventListener("click", () => {
    heroUserPaused = !heroUserPaused;
    heroPause.textContent = heroUserPaused ? "Continuar" : "Pausar";
    heroPause.setAttribute("aria-label", `${heroUserPaused ? "Continuar" : "Pausar"} carrossel`);
    heroPause.setAttribute("aria-pressed", String(heroUserPaused));
    scheduleHeroAdvance();
});

hero.addEventListener("mouseenter", () => {
    heroHovered = true;
});
hero.addEventListener("mouseleave", () => {
    heroHovered = false;
});
hero.addEventListener("focusin", () => {
    heroHasFocus = true;
});
hero.addEventListener("focusout", (event) => {
    heroHasFocus = hero.contains(event.relatedTarget);
});
hero.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") showHeroSlide(activeHeroIndex + 1);
    if (event.key === "ArrowLeft") showHeroSlide(activeHeroIndex - 1);
});
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) scheduleHeroAdvance();
});

for (const link of hero.querySelectorAll("[data-category]")) {
    link.addEventListener("click", () => {
        const categoryLink = categoryLinks.find((item) => item.dataset.category === link.dataset.category);
        if (categoryLink) categoryLink.click();
    });
}

function formatCurrency(value) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const products = new Map(window.cimolProducts.map((product) => [product.id, product]));

function renderCustomerAccount() {
    try {
        const customer = JSON.parse(localStorage.getItem(customerStorageKey));
        if (!customer || typeof customer.name !== "string" || !customer.name.trim()) return;

        const firstName = customer.name.trim().split(/\s+/)[0];
        customerGreeting.textContent = `Olá, ${firstName}`;
        customerAccount.hidden = false;
    } catch (error) {
        customerAccount.hidden = false;
        customerGreeting.textContent = "Cadastre-se";
        showToast(`Não foi possível carregar os dados da conta: ${error.message}`);
    }
}

function updateProducts() {
    const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
    let visibleCount = 0;

    for (const card of productCards) {
        const categoryMatches = activeCategory === "todos" || card.dataset.category === activeCategory;
        const nameMatches = card.textContent.toLocaleLowerCase("pt-BR").includes(query);
        const price = products.get(card.dataset.id).price;
        const priceMatches = (minimumPrice === null || price >= minimumPrice) &&
            (maximumPrice === null || price <= maximumPrice);
        const isVisible = categoryMatches && nameMatches && priceMatches;

        card.hidden = !isVisible;
        if (isVisible) visibleCount++;
    }

    emptyMessage.hidden = visibleCount > 0;
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    updateProducts();
});

searchInput.addEventListener("input", updateProducts);

priceFilter.addEventListener("submit", (event) => {
    event.preventDefault();
    const minimumInput = priceFilter.elements.min;
    const maximumInput = priceFilter.elements.max;
    minimumInput.setCustomValidity("");
    maximumInput.setCustomValidity("");

    if (!priceFilter.reportValidity()) return;

    const nextMinimum = minimumInput.value === "" ? null : Number(minimumInput.value);
    const nextMaximum = maximumInput.value === "" ? null : Number(maximumInput.value);
    if (nextMinimum !== null && nextMaximum !== null && nextMinimum > nextMaximum) {
        maximumInput.setCustomValidity("O preço máximo deve ser igual ou maior que o mínimo.");
        maximumInput.reportValidity();
        return;
    }

    minimumPrice = nextMinimum;
    maximumPrice = nextMaximum;
    updateProducts();
});

priceFilter.addEventListener("reset", () => {
    minimumPrice = null;
    maximumPrice = null;
    priceFilter.elements.max.setCustomValidity("");
    setTimeout(updateProducts, 0);
});

for (const link of categoryLinks) {
    link.addEventListener("click", () => {
        activeCategory = link.dataset.category;
        categoryDropdownToggle.classList.toggle("selected", activeCategory !== "todos");
        for (const categoryLink of categoryLinks) {
            categoryLink.classList.toggle("selected", categoryLink === link);
        }
        updateProducts();
    });
}

function resetCatalogFilters() {
    activeCategory = "todos";
    minimumPrice = null;
    maximumPrice = null;
    searchInput.value = "";
    priceFilter.elements.min.value = "";
    priceFilter.elements.max.value = "";
    priceFilter.elements.min.setCustomValidity("");
    priceFilter.elements.max.setCustomValidity("");
    for (const link of categoryLinks) {
        link.classList.toggle("selected", link.dataset.category === "todos");
    }
    categoryDropdownToggle.classList.remove("selected");
    updateProducts();
}

function navigateToSection(event, section) {
    event.preventDefault();
    resetCatalogFilters();
    window.history.replaceState(null, "", `${window.location.pathname}#${section.id}`);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

const homeSection = document.querySelector("#inicio");
const productsSection = document.querySelector("#produtos");
document.querySelector('.category-nav > a[href="#inicio"]').addEventListener("click", (event) => {
    navigateToSection(event, homeSection);
});
document.querySelector('.category-nav > a[href="#produtos"]:not([data-category])').addEventListener("click", (event) => {
    navigateToSection(event, productsSection);
});
document.querySelector(".site-header .brand").addEventListener("click", (event) => {
    navigateToSection(event, homeSection);
});

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 3000);
}

function saveCart() {
    try {
        localStorage.setItem(cartStorageKey, JSON.stringify([...cart.values()]));
        return true;
    } catch (error) {
        showToast(`A sacola não pôde ser salva neste navegador: ${error.message}`);
        return false;
    }
}

function getCartItemCount() {
    return [...cart.values()].reduce((total, item) => total + item.quantity, 0);
}

function renderCart() {
    saveCart();
    const itemCount = getCartItemCount();
    cartCount.textContent = String(itemCount);
    cartButton.setAttribute("aria-label", `Carrinho com ${itemCount} ${itemCount === 1 ? "produto" : "produtos"}`);
    cartItems.replaceChildren();

    let total = 0;
    for (const item of cart.values()) {
        const subtotal = item.price * item.quantity;
        total += subtotal;

        const row = document.createElement("article");
        row.className = "cart-item";

        const art = document.createElement("div");
        art.className = `cart-item-art ${item.artClass || ""}`;
        const image = document.createElement("img");
        image.src = item.image;
        image.alt = item.imageAlt;
        art.append(image);

        const info = document.createElement("div");
        info.className = "cart-item-info";
        const title = document.createElement("h3");
        title.textContent = item.name;
        const price = document.createElement("p");
        price.className = "cart-item-price";
        price.textContent = `${formatCurrency(item.price)} cada`;
        const lineTotal = document.createElement("p");
        lineTotal.className = "cart-item-subtotal";
        lineTotal.textContent = `Subtotal: ${formatCurrency(subtotal)}`;

        const controls = document.createElement("div");
        controls.className = "cart-item-controls";
        const decrease = document.createElement("button");
        decrease.type = "button";
        decrease.textContent = "−";
        decrease.setAttribute("aria-label", `Diminuir quantidade de ${item.name}`);
        decrease.addEventListener("click", () => changeQuantity(item.id, -1));
        const quantity = document.createElement("span");
        quantity.textContent = String(item.quantity);
        const increase = document.createElement("button");
        increase.type = "button";
        increase.textContent = "+";
        increase.setAttribute("aria-label", `Aumentar quantidade de ${item.name}`);
        increase.addEventListener("click", () => changeQuantity(item.id, 1));
        controls.append(decrease, quantity, increase);

        info.append(title, price, lineTotal, controls);

        const remove = document.createElement("button");
        remove.className = "cart-remove";
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remover ${item.name}`);
        remove.addEventListener("click", () => {
            cart.delete(item.id);
            renderCart();
        });

        row.append(art, info, remove);
        cartItems.append(row);
    }

    const isEmpty = cart.size === 0;
    cartEmpty.hidden = !isEmpty;
    cartFooter.hidden = isEmpty;
    cartItems.hidden = isEmpty;
    cartTotal.textContent = formatCurrency(total);
}

function addToCart(product, amount) {
    const existing = cart.get(product.id);
    const nextQuantity = (existing ? existing.quantity : 0) + amount;
    if (!Number.isInteger(amount) || amount < 1 || nextQuantity > 99) {
        showToast("A quantidade deve estar entre 1 e 99 unidades por produto.");
        return false;
    }

    if (existing) {
        existing.quantity = nextQuantity;
    } else {
        cart.set(product.id, { ...product, quantity: amount });
    }

    renderCart();
    showToast(`${product.name} adicionado à sacola.`);
    return true;
}

function changeQuantity(id, amount) {
    const item = cart.get(id);
    if (!item) return;

    if (amount > 0 && item.quantity >= 99) {
        showToast("O limite é de 99 unidades por produto.");
        return;
    }

    item.quantity += amount;
    if (item.quantity <= 0) cart.delete(id);
    renderCart();
}

function loadCart() {
    try {
        const savedItems = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
        if (!Array.isArray(savedItems)) throw new Error("Os dados salvos não estão no formato esperado.");

        for (const item of savedItems) {
            const product = products.get(item && item.id) ||
                [...products.values()].find((knownProduct) => knownProduct.name === (item && item.name));
            const quantity = Number(item && item.quantity);
            if (product && Number.isInteger(quantity) && quantity > 0 && quantity <= 99) {
                cart.set(product.id, { ...product, quantity });
            }
        }
    } catch (error) {
        showToast(`Não foi possível restaurar a sacola: ${error.message}`);
    }
}

function openCart() {
    renderCart();
    cartOverlay.hidden = false;
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartDrawer.inert = false;
    document.body.classList.add("cart-open");
    cartClose.focus();
}

function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    cartDrawer.inert = true;
    cartOverlay.hidden = true;
    document.body.classList.remove("cart-open");
    cartButton.focus();
}

for (const card of productCards) {
    const product = products.get(card.dataset.id);
    card.querySelector(".add-button").addEventListener("click", () => addToCart(product, 1));
}

cartButton.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
cartContinue.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cartDrawer.classList.contains("open")) closeCart();
});

checkoutButton.addEventListener("click", () => {
    if (cart.size === 0) {
        showToast("Sua sacola está vazia.");
        return;
    }
    window.location.href = "checkout.html";
});

loadCart();
renderCart();
renderCustomerAccount();
const queryParameters = new URLSearchParams(window.location.search);
const initialCategory = categoryLinks.find((link) => link.dataset.category === queryParameters.get("category"));
if (initialCategory) {
    activeCategory = initialCategory.dataset.category;
    categoryDropdownToggle.classList.toggle("selected", activeCategory !== "todos");
    for (const link of categoryLinks) {
        link.classList.toggle("selected", link === initialCategory);
    }
}
const initialSearch = queryParameters.get("search");
if (initialSearch) {
    searchInput.value = initialSearch;
}
if (initialSearch || initialCategory) {
    updateProducts();
}
if (window.location.hash === "#carrinho") openCart();
scheduleHeroAdvance();
