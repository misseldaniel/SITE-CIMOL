const customerStorageKey = "loja-cimol-customer";
const ordersStorageKey = "loja-cimol-orders";
const addressesStorageKey = "loja-cimol-addresses";

const customerDetails = document.querySelector(".customer-profile-details");
const ordersList = document.querySelector(".purchases-list");
const emptyState = document.querySelector(".purchases-empty");
const emptyMessage = emptyState.querySelector("p");
const overviewOrdersList = document.querySelector(".overview-purchases-list");
const overviewEmptyState = document.querySelector(".overview-purchases-empty");
const overviewEmptyMessage = overviewEmptyState.querySelector("p");
const accountFirstName = document.querySelector(".account-first-name");
const noProfileMessage = document.querySelector(".account-no-profile");
const currentPageTitle = document.querySelector(".account-current-page");
const accountViews = [...document.querySelectorAll(".account-view")];
const accountButtons = [...document.querySelectorAll("[data-account-view]")];
const addressesList = document.querySelector(".addresses-list");
const addressesEmpty = document.querySelector(".addresses-empty");
const addressesGuestMessage = document.querySelector(".addresses-guest-message");
const addressAddButton = document.querySelector(".address-add-button");
const addressForm = document.querySelector(".address-form");
const addressFormTitle = document.querySelector(".address-form-title");
const addressCancelButton = document.querySelector(".address-cancel-button");

function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function formatCurrency(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    return element;
}

function renderCustomerProfile(customer) {
    const details = [
        ["Nome completo", customer.name],
        ["E-mail", customer.email],
        ["Telefone", customer.phone],
        ["CEP", customer.cep],
        ["Endereço", customer.address],
        ["Número", customer.number],
        ["Bairro", customer.neighborhood],
        ["Cidade", customer.city],
        ["Estado", customer.state]
    ];

    customerDetails.replaceChildren();
    for (const [label, value] of details) {
        const group = document.createElement("div");
        group.className = "customer-profile-field";
        group.append(
            createTextElement("dt", "", label),
            createTextElement("dd", "", value || "Não informado")
        );
        customerDetails.append(group);
    }
    noProfileMessage.hidden = true;
}

function showAccountView(viewName) {
    const activeButton = accountButtons.find((button) => button.dataset.accountView === viewName);
    if (!activeButton) return;

    for (const view of accountViews) {
        view.hidden = view.dataset.view !== viewName;
    }

    for (const button of document.querySelectorAll(".account-nav-item")) {
        button.classList.toggle("selected", button.dataset.accountView === viewName);
    }

    currentPageTitle.textContent = activeButton.dataset.accountTitle;
}

function getAddresses() {
    const addresses = readStorage(addressesStorageKey);
    return Array.isArray(addresses) ? addresses : [];
}

function getCustomerAddresses(allAddresses, customerEmail) {
    return allAddresses.filter((address) => address.customerEmail === customerEmail);
}

function saveAddresses(addresses) {
    localStorage.setItem(addressesStorageKey, JSON.stringify(addresses));
}

function syncPrimaryAddress(customer, allAddresses) {
    const customerEmail = customer.email.toLocaleLowerCase("pt-BR");
    const customerAddresses = getCustomerAddresses(allAddresses, customerEmail);
    let primaryAddress = customerAddresses.find((address) => address.isDefault);

    if (!primaryAddress && customerAddresses.length > 0) {
        primaryAddress = customerAddresses[0];
    }

    if (primaryAddress) {
        for (const address of customerAddresses) {
            address.isDefault = address.id === primaryAddress.id;
        }
        customer.address = primaryAddress.address;
        customer.number = primaryAddress.number || "";
        customer.complement = primaryAddress.complement || "";
        customer.neighborhood = primaryAddress.neighborhood || "";
        customer.city = primaryAddress.city || "";
        customer.state = primaryAddress.state || "";
        customer.cep = primaryAddress.cep;
    } else {
        customer.address = "";
        customer.number = "";
        customer.complement = "";
        customer.neighborhood = "";
        customer.city = "";
        customer.state = "";
        customer.cep = "";
    }

    saveAddresses(allAddresses);
    localStorage.setItem(customerStorageKey, JSON.stringify(customer));
    renderCustomerProfile(customer);
}

function renderAddressCard(address, customer) {
    const card = document.createElement("article");
    card.className = "saved-address-card";

    const heading = document.createElement("div");
    heading.className = "saved-address-heading";
    heading.append(createTextElement("h2", "", address.label));
    if (address.isDefault) {
        heading.append(createTextElement("span", "default-address-badge", "Principal"));
    }

    const details = document.createElement("div");
    details.className = "saved-address-details";
    details.append(
        createTextElement("p", "", address.recipient),
        createTextElement("p", "", [address.address, address.number].filter(Boolean).join(", ")),
        createTextElement("p", "", address.complement || ""),
        createTextElement("p", "", address.neighborhood || ""),
        createTextElement("p", "", [address.city, address.state].filter(Boolean).join(" - ")),
        createTextElement("p", "", `CEP ${address.cep}`)
    );
    for (const paragraph of [...details.querySelectorAll("p")]) {
        if (!paragraph.textContent) paragraph.remove();
    }

    const actions = document.createElement("div");
    actions.className = "saved-address-actions";
    const editButton = createTextElement("button", "address-action", "Editar");
    editButton.type = "button";
    editButton.addEventListener("click", () => openAddressForm(address, customer));

    const removeButton = createTextElement("button", "address-action address-delete-action", "Excluir");
    removeButton.type = "button";
    removeButton.addEventListener("click", () => {
        if (!window.confirm(`Excluir o endereço "${address.label}"?`)) return;

        const allAddresses = getAddresses().filter((savedAddress) =>
            savedAddress.id !== address.id || savedAddress.customerEmail !== customer.email.toLocaleLowerCase("pt-BR")
        );
        syncPrimaryAddress(customer, allAddresses);
        renderAddressCards(customer, allAddresses);
    });

    actions.append(editButton, removeButton);
    card.append(heading, details, actions);
    return card;
}

function renderAddressCards(customer, allAddresses) {
    const customerAddresses = getCustomerAddresses(allAddresses, customer.email.toLocaleLowerCase("pt-BR"));
    addressesList.replaceChildren();
    addressesEmpty.hidden = customerAddresses.length > 0;
    for (const address of customerAddresses) {
        addressesList.append(renderAddressCard(address, customer));
    }
}

function openAddressForm(address, customer) {
    addressForm.reset();
    addressForm.dataset.addressId = address ? address.id : "";
    addressFormTitle.textContent = address ? "Editar endereço" : "Adicionar endereço";
    addressForm.elements.label.value = address ? address.label : "";
    addressForm.elements.recipient.value = address ? address.recipient : customer.name;
    addressForm.elements.cep.value = address ? address.cep : "";
    addressForm.elements.address.value = address ? address.address : "";
    addressForm.elements.number.value = address ? address.number : "";
    addressForm.elements.complement.value = address ? address.complement : "";
    addressForm.elements.neighborhood.value = address ? address.neighborhood : "";
    addressForm.elements.city.value = address ? address.city : "";
    addressForm.elements.state.value = address ? address.state : "";
    addressForm.elements.isDefault.checked = address ? Boolean(address.isDefault) : getCustomerAddresses(
        getAddresses(),
        customer.email.toLocaleLowerCase("pt-BR")
    ).length === 0;
    addressForm.hidden = false;
    addressForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
    addressForm.elements.label.focus();
}

function initializeCustomerAddresses(customer) {
    addressAddButton.hidden = false;
    const customerEmail = customer.email.toLocaleLowerCase("pt-BR");
    const allAddresses = getAddresses();
    let customerAddresses = getCustomerAddresses(allAddresses, customerEmail);

    if (customerAddresses.length === 0 && (customer.address || customer.cep)) {
        const legacyAddress = {
            id: `address-${Date.now()}`,
            customerEmail,
            label: "Endereço principal",
            recipient: customer.name,
            cep: customer.cep || "",
            address: customer.address || "",
            number: customer.number || "",
            complement: "",
            neighborhood: customer.neighborhood || "",
            city: customer.city || "",
            state: customer.state || "",
            isDefault: true
        };
        allAddresses.push(legacyAddress);
        customerAddresses = [legacyAddress];
        saveAddresses(allAddresses);
    } else if (customerAddresses.length > 0 && !customerAddresses.some((address) => address.isDefault)) {
        customerAddresses[0].isDefault = true;
        saveAddresses(allAddresses);
    }

    renderAddressCards(customer, allAddresses);
}

addressAddButton.addEventListener("click", () => openAddressForm(null, customer));

addressCancelButton.addEventListener("click", () => {
    addressForm.reset();
    addressForm.hidden = true;
    addressForm.dataset.addressId = "";
});

window.bindCepAutofill(addressForm);

addressForm.querySelector('input[name="state"]').addEventListener("input", (event) => {
    event.target.value = event.target.value.toUpperCase().slice(0, 2);
});

addressForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const customerEmail = customer.email.toLocaleLowerCase("pt-BR");
    const data = new FormData(addressForm);
    const values = {
        customerEmail,
        label: data.get("label").trim(),
        recipient: data.get("recipient").trim(),
        cep: data.get("cep").trim(),
        address: data.get("address").trim(),
        number: data.get("number").trim(),
        complement: data.get("complement").trim(),
        neighborhood: data.get("neighborhood").trim(),
        city: data.get("city").trim(),
        state: data.get("state").trim().toUpperCase(),
        isDefault: data.get("isDefault") === "on"
    };
    const allAddresses = getAddresses();
    const addressId = addressForm.dataset.addressId;
    const currentAddressIndex = allAddresses.findIndex((address) =>
        address.id === addressId && address.customerEmail === customerEmail
    );

    if (!addressId) {
        values.id = `address-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        allAddresses.push(values);
    } else if (currentAddressIndex >= 0) {
        values.id = addressId;
        allAddresses[currentAddressIndex] = values;
    }

    const customerAddresses = getCustomerAddresses(allAddresses, customerEmail);
    if (values.isDefault || customerAddresses.length === 1) {
        for (const address of customerAddresses) {
            address.isDefault = address.id === values.id;
        }
    } else if (!customerAddresses.some((address) => address.isDefault)) {
        customerAddresses[0].isDefault = true;
    }

    syncPrimaryAddress(customer, allAddresses);
    renderAddressCards(customer, allAddresses);
    addressForm.reset();
    addressForm.hidden = true;
    addressForm.dataset.addressId = "";
});

function renderOrder(order) {
    const card = document.createElement("article");
    card.className = "purchase-order";

    const summary = document.createElement("div");
    summary.className = "purchase-order-summary";
    const paymentLabels = {
        pix: "PIX",
        debit: "CARTÃO DE DÉBITO",
        credit: `CARTÃO DE CRÉDITO${order.installments > 1 ? ` • ${order.installments}X` : ""}`
    };
    const payment = paymentLabels[order.payment] || "FORMA NÃO INFORMADA";
    const date = new Date(order.date);
    const fields = [
        ["Número do pedido", `#${order.id}`],
        ["Pagamento", payment],
        ["Data", Number.isNaN(date.getTime()) ? "Data indisponível" : date.toLocaleString("pt-BR")]
    ];
    if (Number.isFinite(Number(order.subtotal))) {
        fields.push(["Subtotal", formatCurrency(order.subtotal)]);
    }
    if (Number(order.discount) > 0) {
        fields.push([`Cupom ${order.couponCode || ""}`.trim(), `− ${formatCurrency(order.discount)}`]);
    }
    if (Number.isFinite(Number(order.shipping))) {
        fields.push(["Frete", Number(order.shipping) === 0 ? "Grátis" : formatCurrency(order.shipping)]);
    }
    fields.push(
        ["Valor total", formatCurrency(order.total)],
        ["Status", (order.status || "Confirmado").replace(/^Pedido\s+/i, "").toUpperCase()]
    );

    for (const [label, value] of fields) {
        const field = document.createElement("div");
        field.className = "purchase-order-field";
        field.append(
            createTextElement("strong", "", label),
            createTextElement("span", "", value)
        );
        summary.append(field);
    }
    card.append(summary);

    const items = document.createElement("div");
    items.className = "purchase-order-items";
    items.hidden = true;
    for (const item of Array.isArray(order.items) ? order.items : []) {
        const row = document.createElement("div");
        row.className = "purchase-order-item";
        row.append(
            createTextElement("span", "", `${item.quantity}× ${item.name}`),
            createTextElement("strong", "", formatCurrency(Number(item.price) * Number(item.quantity)))
        );
        items.append(row);
    }

    const actions = document.createElement("div");
    actions.className = "purchase-order-actions";
    const detailButton = createTextElement("button", "order-action order-action-primary", "Ver pedido");
    detailButton.type = "button";
    detailButton.setAttribute("aria-expanded", "false");
    detailButton.addEventListener("click", () => {
        items.hidden = !items.hidden;
        detailButton.setAttribute("aria-expanded", String(!items.hidden));
        detailButton.textContent = items.hidden ? "Ver pedido" : "Ocultar pedido";
    });

    const trackButton = createTextElement("button", "order-action", "Rastrear pedido");
    trackButton.type = "button";
    const trackingMessage = createTextElement(
        "p",
        "purchase-tracking-message",
        "O rastreamento ficará disponível quando o pedido for enviado."
    );
    trackingMessage.hidden = true;
    trackButton.addEventListener("click", () => {
        trackingMessage.hidden = !trackingMessage.hidden;
    });

    actions.append(detailButton, trackButton);
    card.append(actions, trackingMessage, items);
    return card;
}

for (const button of accountButtons) {
    button.addEventListener("click", () => showAccountView(button.dataset.accountView));
}

const customer = readStorage(customerStorageKey);
if (customer && customer.email) {
    accountFirstName.textContent = customer.name.trim().split(/\s+/)[0] || "cliente";
    renderCustomerProfile(customer);
    initializeCustomerAddresses(customer);
    const orders = readStorage(ordersStorageKey);
    const customerOrders = (Array.isArray(orders) ? orders : [])
        .filter((order) => order.customerEmail === customer.email.toLocaleLowerCase("pt-BR"))
        .sort((first, second) => new Date(second.date) - new Date(first.date));

    if (customerOrders.length === 0) {
        emptyState.hidden = false;
        emptyMessage.textContent = "Você ainda não tem compras registradas.";
        overviewEmptyState.hidden = false;
        overviewEmptyMessage.textContent = "Você ainda não tem compras registradas.";
    } else {
        for (const [index, order] of customerOrders.entries()) {
            ordersList.append(renderOrder(order));
            if (index < 3) overviewOrdersList.append(renderOrder(order));
        }
    }
} else {
    noProfileMessage.hidden = false;
    addressesGuestMessage.hidden = false;
    addressesEmpty.hidden = true;
    emptyState.hidden = false;
    emptyMessage.textContent = "Faça uma compra para consultar seu histórico neste navegador.";
    overviewEmptyState.hidden = false;
    overviewEmptyMessage.textContent = "Faça uma compra para consultar seu histórico neste navegador.";
}

showAccountView("overview");
