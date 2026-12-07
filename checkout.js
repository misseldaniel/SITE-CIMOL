const cartStorageKey = "loja-cimol-cart";
const customerStorageKey = "loja-cimol-customer";
const ordersStorageKey = "loja-cimol-orders";
const couponStorageKey = "loja-cimol-coupon";
const freeShippingThreshold = 500;
const couponCodes = ["CIMOL10", "MADDFAM10"];

const registration = document.querySelector(".checkout-registration");
const summary = document.querySelector(".checkout-summary");
const success = document.querySelector(".checkout-success");
const form = document.querySelector(".checkout-form");
const customerElement = document.querySelector(".checkout-customer");
const productsElement = document.querySelector(".checkout-products");
const totalElement = document.querySelector(".checkout-total");
const confirmButton = document.querySelector(".confirm-purchase");
const couponForm = document.querySelector(".coupon-form");
const couponInput = couponForm.elements.coupon;
const couponRemoveButton = document.querySelector(".coupon-remove");
const couponFeedback = document.querySelector(".coupon-feedback");
const steps = [...document.querySelectorAll(".checkout-steps span")];
const paymentInputs = [...document.querySelectorAll('input[name="payment"]')];
const installmentsField = document.querySelector(".credit-installments");
const installmentsSelect = document.querySelector('select[name="installments"]');
const feedback = document.querySelector(".checkout-feedback");
const cpfInput = form.elements.cpf;
const phoneInput = form.elements.phone;
const cepInput = form.elements.cep;
const stateInput = form.elements.state;

const paymentLabels = {
    pix: "Pix",
    credit: "Cartão de crédito"
};
let appliedCouponCode = "";

function getCart() {
    const savedCart = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
    if (!Array.isArray(savedCart)) throw new Error("Os dados da sacola estão inválidos. Volte à loja e revise os produtos.");

    return savedCart.filter((item) =>
        item && typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) && Number(item.price) >= 0 &&
        Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
    );
}

function getCustomer() {
    const savedCustomer = JSON.parse(localStorage.getItem(customerStorageKey) || "null");
    return savedCustomer && typeof savedCustomer === "object" ? savedCustomer : null;
}

function formatCurrency(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function getCpfDigits(value) {
    return String(value || "").replace(/\D/g, "");
}

function isValidCpf(value) {
    const cpf = getCpfDigits(value);
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

    const calculateDigit = (length) => {
        let sum = 0;
        for (let index = 0; index < length; index++) {
            sum += Number(cpf[index]) * (length + 1 - index);
        }
        const remainder = (sum * 10) % 11;
        return remainder === 10 ? 0 : remainder;
    };

    return calculateDigit(9) === Number(cpf[9]) && calculateDigit(10) === Number(cpf[10]);
}

function setFeedback(message, isError) {
    feedback.textContent = message;
    feedback.classList.toggle("error", Boolean(isError));
}

function paymentSelection() {
    return document.querySelector('input[name="payment"]:checked').value;
}

function currentTotal(cart) {
    return cart.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);
}

function getOrderTotals(cart) {
    const subtotal = Math.round(currentTotal(cart) * 100) / 100;
    const discount = couponCodes.includes(appliedCouponCode)
        ? Math.round(subtotal * 0.1 * 100) / 100
        : 0;
    const shipping = subtotal >= freeShippingThreshold ? 0 : 19.9;
    return {
        subtotal,
        discount,
        shipping,
        total: Math.round((subtotal - discount + shipping) * 100) / 100
    };
}

function describeInstallments(total, count) {
    const totalCents = Math.round(total * 100);
    const baseCents = Math.floor(totalCents / count);
    const extraCents = totalCents % count;
    const amounts = new Map();

    for (let index = 0; index < count; index++) {
        const amount = (baseCents + (index < extraCents ? 1 : 0)) / 100;
        amounts.set(amount, (amounts.get(amount) || 0) + 1);
    }

    return [...amounts.entries()]
        .map(([amount, repetitions]) => `${repetitions > 1 ? `${repetitions}x de ` : ""}${formatCurrency(amount)}`)
        .join(" + ");
}

function updateInstallmentOptions(total) {
    const selectedCount = Number(installmentsSelect.value) || 1;
    installmentsSelect.replaceChildren();
    for (let count = 1; count <= 12; count++) {
        const option = document.createElement("option");
        option.value = String(count);
        option.textContent = `${count}x — ${describeInstallments(total, count)}`;
        installmentsSelect.append(option);
    }
    installmentsSelect.value = String(Math.min(selectedCount, 12));
}

function appendTotalRow(label, value, className) {
    const row = document.createElement("div");
    row.className = `checkout-total-row ${className || ""}`.trim();
    const rowLabel = document.createElement("span");
    rowLabel.textContent = label;
    const rowValue = document.createElement("strong");
    rowValue.textContent = value;
    row.append(rowLabel, rowValue);
    totalElement.append(row);
}

function renderSummary(customer) {
    const cart = getCart();
    if (cart.length === 0) {
        window.location.href = "index.html";
        return false;
    }

    registration.hidden = true;
    summary.hidden = false;
    success.hidden = true;
    steps.forEach((step, index) => step.classList.toggle("active", index === 1));

    customerElement.replaceChildren();
    const name = document.createElement("strong");
    name.textContent = customer.name;
    const details = document.createElement("p");
    const address = [
        customer.address,
        customer.number ? `Nº ${customer.number}` : "",
        customer.complement,
        customer.neighborhood,
        [customer.city, customer.state].filter(Boolean).join(" - "),
        customer.cep
    ].filter(Boolean).join(", ");
    details.textContent = `${address} • ${customer.email} • ${customer.phone}`;
    customerElement.append(name, details);

    productsElement.replaceChildren();
    for (const item of cart) {
        const row = document.createElement("div");
        row.className = "checkout-product";
        const description = document.createElement("span");
        description.textContent = `${item.quantity}× ${item.name} · ${formatCurrency(item.price)} cada`;
        const price = document.createElement("strong");
        price.textContent = formatCurrency(Number(item.price) * Number(item.quantity));
        row.append(description, price);
        productsElement.append(row);
    }

    couponInput.value = appliedCouponCode;
    couponRemoveButton.hidden = !appliedCouponCode;
    updatePaymentSummary();
    return true;
}

function updatePaymentSummary() {
    const cart = getCart();
    const totals = getOrderTotals(cart);
    const payment = paymentSelection();
    installmentsField.hidden = payment !== "credit";

    totalElement.replaceChildren();
    appendTotalRow("Subtotal dos produtos", formatCurrency(totals.subtotal));
    if (totals.discount > 0) {
        appendTotalRow(`Cupom ${appliedCouponCode} (10%)`, `− ${formatCurrency(totals.discount)}`, "discount-row");
    }
    appendTotalRow("Frete", totals.shipping === 0 ? "Grátis" : formatCurrency(totals.shipping));
    appendTotalRow("Total demonstrativo", formatCurrency(totals.total), "grand-total");

    if (payment === "credit") {
        updateInstallmentOptions(totals.total);
        const installment = document.createElement("span");
        installment.className = "installment-summary";
        installment.textContent = `Parcelas estimadas sem juros: ${describeInstallments(totals.total, Number(installmentsSelect.value))}`;
        totalElement.append(installment);
    }
}

function setCouponFeedback(message, isError) {
    couponFeedback.textContent = message;
    couponFeedback.classList.toggle("error", Boolean(isError));
}

couponForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const code = couponInput.value.trim().toUpperCase();
    if (!couponCodes.includes(code)) {
        setCouponFeedback("Cupom não reconhecido. Confira o código e tente novamente.", true);
        return;
    }

    try {
        localStorage.setItem(couponStorageKey, code);
        appliedCouponCode = code;
        couponInput.value = code;
        couponRemoveButton.hidden = false;
        setCouponFeedback("Cupom aplicado: 10% de desconto nos produtos.", false);
        updatePaymentSummary();
    } catch (error) {
        setCouponFeedback(`Não foi possível salvar o cupom neste navegador: ${error.message}`, true);
    }
});

couponRemoveButton.addEventListener("click", () => {
    try {
        localStorage.removeItem(couponStorageKey);
        appliedCouponCode = "";
        couponInput.value = "";
        couponRemoveButton.hidden = true;
        setCouponFeedback("Cupom removido.", false);
        updatePaymentSummary();
    } catch (error) {
        setCouponFeedback(`Não foi possível remover o cupom: ${error.message}`, true);
    }
});

function saveCustomerFromForm() {
    const data = new FormData(form);
    return {
        name: data.get("name").trim(),
        cpf: data.get("cpf").trim(),
        email: data.get("email").trim(),
        phone: data.get("phone").trim(),
        cep: data.get("cep").trim(),
        address: data.get("address").trim(),
        number: data.get("number").trim(),
        complement: data.get("complement").trim(),
        neighborhood: data.get("neighborhood").trim(),
        city: data.get("city").trim(),
        state: data.get("state").trim().toUpperCase()
    };
}

function isCompleteCustomer(customer) {
    const phoneDigits = getCpfDigits(customer && customer.phone);
    return customer && typeof customer.name === "string" && customer.name.trim() &&
        isValidCpf(customer.cpf || "") && customer.email &&
        phoneDigits.length >= 10 && phoneDigits.length <= 11 &&
        getCpfDigits(customer.cep || "").length === 8 &&
        customer.address && customer.number && customer.neighborhood &&
        customer.city && /^[A-Z]{2}$/.test(customer.state || "");
}

function fillCustomerForm(customer) {
    for (const field of form.elements) {
        if (field.name && customer[field.name]) {
            field.value = field.name === "state" ? customer[field.name].toUpperCase() : customer[field.name];
        }
    }
}

function renderOrderConfirmation(order) {
    const confirmation = document.querySelector(".checkout-success-order");
    confirmation.replaceChildren();

    const orderNumber = document.createElement("strong");
    orderNumber.textContent = `Número do pedido: ${order.id}`;
    confirmation.append(orderNumber);

    for (const item of order.items) {
        const row = document.createElement("p");
        row.textContent = `${item.quantity}× ${item.name} — ${formatCurrency(Number(item.price) * Number(item.quantity))}`;
        confirmation.append(row);
    }

    const subtotal = document.createElement("p");
    subtotal.textContent = `Subtotal: ${formatCurrency(order.subtotal)}`;
    confirmation.append(subtotal);
    if (order.discount > 0) {
        const discount = document.createElement("p");
        discount.textContent = `Cupom ${order.couponCode}: − ${formatCurrency(order.discount)}`;
        confirmation.append(discount);
    }

    const shipping = document.createElement("p");
    shipping.textContent = `Frete: ${order.shipping === 0 ? "Grátis" : formatCurrency(order.shipping)}`;
    confirmation.append(shipping);

    const payment = document.createElement("p");
    payment.textContent = `Pagamento: ${paymentLabels[order.payment]}${order.payment === "credit" ? ` · ${order.installments}x (${describeInstallments(order.total, order.installments)})` : ""}`;
    const total = document.createElement("strong");
    total.textContent = `Total: ${formatCurrency(order.total)}`;
    confirmation.append(payment, total);
}

function readOrders() {
    const orders = JSON.parse(localStorage.getItem(ordersStorageKey) || "[]");
    if (!Array.isArray(orders)) throw new Error("O histórico de pedidos está inválido.");
    return orders;
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    setFeedback("", false);
    cpfInput.setCustomValidity(isValidCpf(cpfInput.value) ? "" : "Informe um CPF válido.");
    const phoneDigits = getCpfDigits(phoneInput.value);
    phoneInput.setCustomValidity(phoneDigits.length >= 10 && phoneDigits.length <= 11
        ? ""
        : "Informe um telefone com DDD.");
    cepInput.setCustomValidity(getCpfDigits(cepInput.value).length === 8
        ? ""
        : "Informe um CEP com 8 números.");
    stateInput.setCustomValidity(/^[A-Z]{2}$/.test(stateInput.value.trim())
        ? ""
        : "Informe a sigla de 2 letras do estado.");
    if (!form.reportValidity()) return;

    const customer = saveCustomerFromForm();
    try {
        localStorage.setItem(customerStorageKey, JSON.stringify(customer));
        renderSummary(customer);
    } catch (error) {
        setFeedback(`Não foi possível salvar seus dados neste navegador: ${error.message}`, true);
    }
});

window.bindCepAutofill(form);

confirmButton.addEventListener("click", () => {
    setFeedback("", false);
    let cart;
    let customer;
    let orders;

    try {
        cart = getCart();
        customer = getCustomer();
        orders = readOrders();
    } catch (error) {
        setFeedback(`Não foi possível registrar o pedido: ${error.message}`, true);
        return;
    }

    if (!cart.length) {
        setFeedback("Sua sacola está vazia. Volte à loja para escolher produtos.", true);
        return;
    }
    if (!isCompleteCustomer(customer)) {
        setFeedback("Seus dados estão incompletos. Volte e preencha o cadastro novamente.", true);
        registration.hidden = false;
        summary.hidden = true;
        steps.forEach((step, index) => step.classList.toggle("active", index === 0));
        return;
    }

    const payment = paymentSelection();
    const totals = getOrderTotals(cart);
    const order = {
        id: `CIM-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        date: new Date().toISOString(),
        customerEmail: customer.email.toLocaleLowerCase("pt-BR"),
        customerName: customer.name,
        items: cart,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        couponCode: appliedCouponCode,
        total: totals.total,
        payment,
        installments: payment === "credit" ? Number(installmentsSelect.value) : 1,
        status: "Registrado neste navegador — pagamento não processado"
    };

    try {
        localStorage.setItem(ordersStorageKey, JSON.stringify([order, ...orders]));
        localStorage.removeItem(cartStorageKey);
    } catch (error) {
        setFeedback(`Não foi possível salvar o pedido neste navegador: ${error.message}`, true);
        return;
    }

    renderOrderConfirmation(order);
    summary.hidden = true;
    success.hidden = false;
    steps.forEach((step) => step.classList.add("active"));
});

cpfInput.addEventListener("input", () => {
    cpfInput.setCustomValidity("");
    const digits = getCpfDigits(cpfInput.value).slice(0, 11);
    if (digits.length > 9) {
        cpfInput.value = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
    } else if (digits.length > 6) {
        cpfInput.value = `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    } else if (digits.length > 3) {
        cpfInput.value = `${digits.slice(0, 3)}.${digits.slice(3)}`;
    } else {
        cpfInput.value = digits;
    }
});

phoneInput.addEventListener("input", () => {
    phoneInput.setCustomValidity("");
});

cepInput.addEventListener("input", () => {
    cepInput.setCustomValidity("");
});

stateInput.addEventListener("input", () => {
    stateInput.value = stateInput.value.toUpperCase().slice(0, 2);
    stateInput.setCustomValidity("");
});

for (const input of paymentInputs) {
    input.addEventListener("change", updatePaymentSummary);
}
installmentsSelect.addEventListener("change", updatePaymentSummary);

try {
    const savedCoupon = localStorage.getItem(couponStorageKey);
    appliedCouponCode = couponCodes.includes(savedCoupon) ? savedCoupon : "";
    const customer = getCustomer();
    if (customer) {
        fillCustomerForm(customer);
        if (isCompleteCustomer(customer)) renderSummary(customer);
    }

    if (getCart().length === 0) {
        window.location.href = "index.html";
    }
} catch (error) {
    setFeedback(`Não foi possível carregar os dados do pedido: ${error.message}`, true);
}
