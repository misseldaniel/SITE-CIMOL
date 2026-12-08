// Referências aos elementos do catálogo, cabeçalho, conta e sacola no HTML.
const productCards = [...document.querySelectorAll(".product-card")]; // Todos os cartões de produto.
const categoryLinks = [...document.querySelectorAll(".category-nav [data-category]")]; // Links que filtram por categoria.
const searchForm = document.querySelector(".search"); // Formulário de busca.
const searchInput = document.querySelector("#search-input"); // Campo onde se digita o termo da busca.
const priceFilter = document.querySelector(".price-filter"); // Formulário de filtro por preço.
const cartButton = document.querySelector(".cart-button"); // Botão que abre a sacola.
const cartCount = document.querySelector(".cart-count"); // Número total de unidades na sacola.
const emptyMessage = document.querySelector(".empty-message"); // Mensagem para busca sem resultados.
const toast = document.querySelector(".toast"); // Aviso temporário mostrado na tela.
const cartOverlay = document.querySelector(".cart-overlay"); // Fundo escuro atrás do painel da sacola.
const cartDrawer = document.querySelector(".cart-drawer"); // Painel lateral da sacola.
const cartClose = document.querySelector(".cart-close"); // Botão para fechar a sacola.
const cartContinue = document.querySelector(".cart-continue"); // Botão para voltar às compras.
const cartItems = document.querySelector(".cart-items"); // Área onde os itens da sacola são montados.
const cartEmpty = document.querySelector(".cart-empty"); // Aviso de sacola vazia.
const cartFooter = document.querySelector(".cart-footer"); // Rodapé com subtotal e botão de checkout.
const cartTotal = document.querySelector(".cart-total strong"); // Elemento que mostra o subtotal.
const checkoutButton = document.querySelector(".checkout-button"); // Botão para ir ao checkout.
const customerAccount = document.querySelector(".customer-account"); // Link para a área de conta.
const customerGreeting = document.querySelector(".customer-greeting"); // Texto de saudação do cliente.
const categoryDropdownToggle = document.querySelector(".category-dropdown-toggle"); // Botão que indica categoria ativa.
const hero = document.querySelector(".hero"); // Área do carrossel principal.
const heroSlides = [...document.querySelectorAll(".hero-slide")]; // Slides disponíveis no carrossel.
const heroDots = [...document.querySelectorAll(".hero-dot")]; // Botões para escolher cada slide.
const heroPrevious = document.querySelector(".hero-previous"); // Botão para voltar um slide.
const heroNext = document.querySelector(".hero-next"); // Botão para avançar um slide.
const heroPause = document.querySelector(".hero-pause"); // Botão para pausar ou continuar o carrossel.
const heroIndex = document.querySelector(".hero-index"); // Indicador numérico do slide atual.

// Estado atual dos filtros, avisos e carrossel.
let activeCategory = "todos"; // Categoria aplicada; "todos" mostra o catálogo inteiro.
let minimumPrice = null; // Preço mínimo; null significa sem limite mínimo.
let maximumPrice = null; // Preço máximo; null significa sem limite máximo.
let toastTimer; // Temporizador para esconder o aviso.
let activeHeroIndex = 0; // Posição do slide atualmente visível.
let heroTimer; // Temporizador para avançar o carrossel automaticamente.
let heroUserPaused = false; // Indica se a pessoa pausou o carrossel.
let heroHovered = false; // Indica se o ponteiro está sobre o carrossel.
let heroHasFocus = false; // Indica se um controle do carrossel está focado.
const cart = new Map(); // Produtos da sacola organizados pelo identificador do produto.
const cartStorageKey = "loja-cimol-cart"; // Chave do localStorage usada para guardar a sacola.
const customerStorageKey = "loja-cimol-customer"; // Chave do localStorage usada para ler os dados do cliente.

// Verifica se o carrossel pode avançar sem interromper a interação do usuário.
function canAutoAdvanceHero() {
    return !heroUserPaused && !heroHovered && !heroHasFocus &&
        !document.hidden;
}

// Agenda o próximo slide, respeitando pausa, foco, ponteiro e aba do navegador.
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

// Ativa o slide solicitado, atualiza indicadores acessíveis e agenda o próximo.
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

// Liga setas e pontos do carrossel à troca de slides.
heroPrevious.addEventListener("click", () => showHeroSlide(activeHeroIndex - 1));
heroNext.addEventListener("click", () => showHeroSlide(activeHeroIndex + 1));
for (const [index, dot] of heroDots.entries()) {
    dot.addEventListener("click", () => showHeroSlide(index));
}

heroPause.addEventListener("click", () => {
    // Alterna pausa manual e atualiza texto e atributos acessíveis do botão.
    heroUserPaused = !heroUserPaused;
    heroPause.textContent = heroUserPaused ? "Continuar" : "Pausar";
    heroPause.setAttribute("aria-label", `${heroUserPaused ? "Continuar" : "Pausar"} carrossel`);
    heroPause.setAttribute("aria-pressed", String(heroUserPaused));
    scheduleHeroAdvance();
});

// Pausa o avanço automático enquanto a pessoa aponta ou navega pelo carrossel.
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

// Faz os links de categoria do banner ativarem o filtro correspondente.
for (const link of hero.querySelectorAll("[data-category]")) {
    link.addEventListener("click", () => {
        const categoryLink = categoryLinks.find((item) => item.dataset.category === link.dataset.category);
        if (categoryLink) categoryLink.click();
    });
}

// Formata números como valores em reais.
function formatCurrency(value) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Cria um mapa de produtos para localizar rapidamente os dados pelo ID.
const products = new Map(window.cimolProducts.map((product) => [product.id, product]));

// Mostra o primeiro nome do cliente salvo no link da conta.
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

// Filtra os cartões combinando busca, categoria e faixa de preço.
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

// Executa a busca ao enviar o formulário ou enquanto o usuário digita.
searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    updateProducts();
});

searchInput.addEventListener("input", updateProducts);

// Aplica a faixa de preço informada e rejeita limites invertidos.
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

// Limpa os limites de preço e atualiza os produtos visíveis.
priceFilter.addEventListener("reset", () => {
    minimumPrice = null;
    maximumPrice = null;
    priceFilter.elements.max.setCustomValidity("");
    setTimeout(updateProducts, 0);
});

// Atualiza a categoria ativa e refaz o filtro do catálogo.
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

// Restaura busca, categoria e preços para mostrar o catálogo completo.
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

// Navega até uma seção depois de limpar os filtros ativos.
function navigateToSection(event, section) {
    event.preventDefault();
    resetCatalogFilters();
    window.history.replaceState(null, "", `${window.location.pathname}#${section.id}`);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Seções da página usadas pelos links de Início e Produtos.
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

// Exibe um aviso temporário e reinicia seu temporizador a cada mensagem.
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 3000);
}

// Persiste a sacola atual no navegador e informa se houve erro ao salvar.
function saveCart() {
    try {
        localStorage.setItem(cartStorageKey, JSON.stringify([...cart.values()]));
        return true;
    } catch (error) {
        showToast(`A sacola não pôde ser salva neste navegador: ${error.message}`);
        return false;
    }
}

// Soma as quantidades de todos os produtos da sacola.
function getCartItemCount() {
    return [...cart.values()].reduce((total, item) => total + item.quantity, 0);
}

// Salva e redesenha os itens, contador, subtotal e estado vazio da sacola.
function renderCart() {
    saveCart();
    const itemCount = getCartItemCount();
    cartCount.textContent = String(itemCount);
    cartButton.setAttribute("aria-label", `Carrinho com ${itemCount} ${itemCount === 1 ? "produto" : "produtos"}`);
    cartItems.replaceChildren();

    let total = 0; // Acumula o subtotal da sacola.
    for (const item of cart.values()) {
        const subtotal = item.price * item.quantity; // Calcula o valor desta linha da sacola.
        total += subtotal;

        const row = document.createElement("article"); // Contêiner visual de um produto.
        row.className = "cart-item";

        const art = document.createElement("div"); // Área da imagem do produto.
        art.className = `cart-item-art ${item.artClass || ""}`;
        const image = document.createElement("img"); // Imagem e texto alternativo do produto.
        image.src = item.image;
        image.alt = item.imageAlt;
        art.append(image);

        const info = document.createElement("div"); // Área com nome, preços e controle de quantidade.
        info.className = "cart-item-info";
        const title = document.createElement("h3");
        title.textContent = item.name;
        const price = document.createElement("p");
        price.className = "cart-item-price";
        price.textContent = `${formatCurrency(item.price)} cada`;
        const lineTotal = document.createElement("p");
        lineTotal.className = "cart-item-subtotal";
        lineTotal.textContent = `Subtotal: ${formatCurrency(subtotal)}`;

        const controls = document.createElement("div"); // Botões para alterar quantidade.
        controls.className = "cart-item-controls";
        const decrease = document.createElement("button"); // Diminui uma unidade.
        decrease.type = "button";
        decrease.textContent = "−";
        decrease.setAttribute("aria-label", `Diminuir quantidade de ${item.name}`);
        decrease.addEventListener("click", () => changeQuantity(item.id, -1));
        const quantity = document.createElement("span"); // Mostra a quantidade atual.
        quantity.textContent = String(item.quantity);
        const increase = document.createElement("button"); // Aumenta uma unidade.
        increase.type = "button";
        increase.textContent = "+";
        increase.setAttribute("aria-label", `Aumentar quantidade de ${item.name}`);
        increase.addEventListener("click", () => changeQuantity(item.id, 1));
        controls.append(decrease, quantity, increase);

        info.append(title, price, lineTotal, controls);

        const remove = document.createElement("button"); // Remove o produto completamente da sacola.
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

    const isEmpty = cart.size === 0; // Define se devem aparecer a mensagem vazia ou o subtotal.
    cartEmpty.hidden = !isEmpty;
    cartFooter.hidden = isEmpty;
    cartItems.hidden = isEmpty;
    cartTotal.textContent = formatCurrency(total);
}

// Adiciona novas unidades de um produto, respeitando o limite de 99.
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

// Altera a quantidade de um item e o remove se ela chegar a zero.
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

// Restaura e valida os itens da sacola salvos anteriormente.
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

// Abre o painel da sacola e move o foco para o botão de fechar.
function openCart() {
    renderCart();
    cartOverlay.hidden = false;
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    cartDrawer.inert = false;
    document.body.classList.add("cart-open");
    cartClose.focus();
}

// Fecha o painel da sacola e devolve o foco ao botão que o abriu.
function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    cartDrawer.inert = true;
    cartOverlay.hidden = true;
    document.body.classList.remove("cart-open");
    cartButton.focus();
}

// Liga o botão de cada cartão à ação de adicionar aquele produto à sacola.
for (const card of productCards) {
    const product = products.get(card.dataset.id);
    card.querySelector(".add-button").addEventListener("click", () => addToCart(product, 1));
}

// Conecta os botões e a área externa às ações de abrir e fechar a sacola.
cartButton.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
cartContinue.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cartDrawer.classList.contains("open")) closeCart();
});

// Só navega ao checkout se houver pelo menos um produto na sacola.
checkoutButton.addEventListener("click", () => {
    if (cart.size === 0) {
        showToast("Sua sacola está vazia.");
        return;
    }
    window.location.href = "checkout.html";
});

// Inicializa a sacola, a saudação do cliente e os filtros recebidos pela URL.
loadCart();
renderCart();
renderCustomerAccount();
// Lê os parâmetros da URL para abrir a loja já filtrada por busca ou categoria.
const queryParameters = new URLSearchParams(window.location.search);
const initialCategory = categoryLinks.find((link) => link.dataset.category === queryParameters.get("category"));
if (initialCategory) {
    activeCategory = initialCategory.dataset.category;
    categoryDropdownToggle.classList.toggle("selected", activeCategory !== "todos");
    for (const link of categoryLinks) {
        link.classList.toggle("selected", link === initialCategory);
    }
}
// Aplica na busca o termo recebido no parâmetro ?search=.
const initialSearch = queryParameters.get("search");
if (initialSearch) {
    searchInput.value = initialSearch;
}
if (initialSearch || initialCategory) {
    updateProducts();
}
// Abre a sacola automaticamente quando a URL termina com #carrinho.
if (window.location.hash === "#carrinho") openCart();
// Inicia o avanço automático do carrossel.
scheduleHeroAdvance();
