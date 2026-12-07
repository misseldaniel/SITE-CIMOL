const productCatalog = new Map(window.cimolProducts.map((product) => [product.id, product]));
const productId = new URLSearchParams(window.location.search).get("id");
const product = productCatalog.get(productId);
const loadingMessage = document.querySelector(".product-loading");
const productLayout = document.querySelector(".product-detail-layout");
const notFoundMessage = document.querySelector(".product-not-found");
const productArt = document.querySelector(".product-detail-art");
const productCategory = document.querySelector(".product-detail-category");
const productName = document.querySelector("#product-name");
const productDescription = document.querySelector(".product-detail-description");
const productPrice = document.querySelector(".product-buy-price");
const quantityInput = document.querySelector("#product-quantity");
const addToCartButton = document.querySelector(".product-add-to-cart");
const buyNowButton = document.querySelector(".product-buy-now");
const purchaseFeedback = document.querySelector(".product-purchase-feedback");
const searchForm = document.querySelector(".product-page-search");
const searchInput = document.querySelector("#product-search-input");
const categoryLinks = [...document.querySelectorAll(".category-nav [data-category]")];
const categoryDropdown = document.querySelector(".category-dropdown");
const categoryDropdownToggle = document.querySelector(".category-dropdown-toggle");
const customerAccount = document.querySelector(".customer-account");
const customerGreeting = document.querySelector(".customer-greeting");
const cartLink = document.querySelector(".cart-button");
const cartCount = document.querySelector(".cart-count");
const cartStorageKey = "loja-cimol-cart";
const customerStorageKey = "loja-cimol-customer";

function formatCurrency(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function setPurchaseFeedback(message, isError) {
    purchaseFeedback.textContent = message;
    purchaseFeedback.classList.toggle("error", Boolean(isError));
}

function readCart() {
    const savedCart = localStorage.getItem(cartStorageKey);
    if (savedCart === null) return [];

    const cart = JSON.parse(savedCart);
    if (!Array.isArray(cart)) throw new Error("Os dados salvos da sacola não estão no formato esperado.");
    return cart;
}

function updateHeaderCart() {
    try {
        const cart = readCart();
        const count = cart.reduce((total, item) => {
            const knownProduct = item && (productCatalog.get(item.id) ||
                [...productCatalog.values()].find((known) => known.name === item.name));
            const quantity = Number(item && item.quantity);
            return knownProduct && Number.isInteger(quantity) && quantity > 0 && quantity <= 99
                ? total + quantity
                : total;
        }, 0);
        cartCount.textContent = String(count);
        cartLink.setAttribute("aria-label", `Carrinho com ${count} ${count === 1 ? "produto" : "produtos"}`);
    } catch (error) {
        cartCount.textContent = "!";
        cartLink.setAttribute("aria-label", "Carrinho indisponível");
        setPurchaseFeedback(`Não foi possível carregar a sacola: ${error.message}`, true);
    }
}

function renderHeaderAccount() {
    try {
        const customer = JSON.parse(localStorage.getItem(customerStorageKey));
        if (!customer || typeof customer.name !== "string" || !customer.name.trim()) return;

        customerGreeting.textContent = `Olá, ${customer.name.trim().split(/\s+/)[0]}`;
        customerAccount.hidden = false;
    } catch (error) {
        setPurchaseFeedback(`Não foi possível carregar os dados da conta: ${error.message}`, true);
    }
}

function addProductToCart(goToCheckout) {
    quantityInput.setCustomValidity("");
    if (!quantityInput.reportValidity()) return;

    const amount = Number(quantityInput.value);
    if (!Number.isInteger(amount) || amount < 1 || amount > 99) {
        quantityInput.setCustomValidity("Escolha uma quantidade entre 1 e 99.");
        quantityInput.reportValidity();
        return;
    }

    let cart;
    try {
        cart = readCart();
    } catch (error) {
        setPurchaseFeedback(`Não foi possível carregar a sacola: ${error.message}`, true);
        return;
    }

    const existingItem = cart.find((item) =>
        item && (item.id === product.id || (!item.id && item.name === product.name))
    );
    const currentQuantity = existingItem ? Number(existingItem.quantity) : 0;
    if (!Number.isInteger(currentQuantity) || currentQuantity < 0 || currentQuantity + amount > 99) {
        quantityInput.setCustomValidity("O limite é de 99 unidades deste produto na sacola.");
        quantityInput.reportValidity();
        return;
    }

    if (existingItem) {
        Object.assign(existingItem, product, { quantity: currentQuantity + amount });
    } else {
        cart.push({ ...product, quantity: amount });
    }

    try {
        localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    } catch (error) {
        setPurchaseFeedback(`Não foi possível salvar o produto na sacola: ${error.message}`, true);
        return;
    }

    updateHeaderCart();
    if (goToCheckout) {
        window.location.href = "checkout.html";
        return;
    }

    setPurchaseFeedback(`${amount} ${amount === 1 ? "unidade adicionada" : "unidades adicionadas"} à sacola.`, false);
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();
    const destination = query
        ? `index.html?search=${encodeURIComponent(query)}#produtos`
        : "index.html#produtos";
    window.location.href = destination;
});

quantityInput.addEventListener("input", () => quantityInput.setCustomValidity(""));
addToCartButton.addEventListener("click", () => addProductToCart(false));
buyNowButton.addEventListener("click", () => addProductToCart(true));

if (product) {
    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.imageAlt;
    productArt.className = `product-detail-art ${product.artClass}`;
    productArt.append(image);
    productCategory.textContent = product.categoryLabel;
    productName.textContent = product.name;
    productDescription.textContent = product.description;
    productPrice.textContent = formatCurrency(product.price);
    document.querySelector(".product-breadcrumb-name").textContent = product.name;
    for (const link of categoryLinks) {
        link.classList.toggle("selected", link.dataset.category === product.category);
    }
    categoryDropdownToggle.classList.toggle("selected", categoryLinks.some(
        (link) => link.dataset.category === product.category
    ));
    document.title = `${product.name} — Maddfam`;
    document.querySelector('meta[name="description"]').content = product.description;
    loadingMessage.hidden = true;
    productLayout.hidden = false;
} else {
    document.title = "Produto não encontrado — Maddfam";
    loadingMessage.hidden = true;
    notFoundMessage.hidden = false;
}

renderHeaderAccount();
updateHeaderCart();
window.addEventListener("storage", updateHeaderCart);
