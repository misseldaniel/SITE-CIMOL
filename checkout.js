// Nome da chave onde os produtos da sacola ficam salvos.
const cartStorageKey = "loja-cimol-cart";
// Nome da chave onde os dados do cliente ficam salvos.
const customerStorageKey = "loja-cimol-customer";
// Nome da chave onde o histórico de pedidos fica salvo.
const ordersStorageKey = "loja-cimol-orders";
// Nome da chave onde o cupom aplicado fica salvo.
const couponStorageKey = "loja-cimol-coupon";
// Regras comerciais do checkout demonstrativo.
const freeShippingThreshold = 500; // Valor mínimo para frete grátis.
const couponCodes = ["CIMOL10", "MADDFAM10"]; // Cupons aceitos, com 10% de desconto.

// Localiza no HTML cada elemento usado ou atualizado pelo checkout.
const registration = document.querySelector(".checkout-registration"); // Etapa de identificação do cliente.
const summary = document.querySelector(".checkout-summary"); // Etapa de revisão do pedido.
const success = document.querySelector(".checkout-success"); // Tela exibida após registrar o pedido.
const form = document.querySelector(".checkout-form"); // Formulário com os dados do cliente.
const customerElement = document.querySelector(".checkout-customer"); // Área que exibe cliente e endereço.
const productsElement = document.querySelector(".checkout-products"); // Área que lista os produtos da sacola.
const totalElement = document.querySelector(".checkout-total"); // Área que exibe subtotal, frete e total.
const confirmButton = document.querySelector(".confirm-purchase"); // Botão que registra o pedido demonstrativo.
const couponForm = document.querySelector(".coupon-form"); // Formulário para aplicar um cupom.
const couponInput = couponForm.elements.coupon; // Campo onde se digita o código do cupom.
const couponRemoveButton = document.querySelector(".coupon-remove"); // Botão para remover o cupom.
const couponFeedback = document.querySelector(".coupon-feedback"); // Mensagem sobre o resultado do cupom.
const steps = [...document.querySelectorAll(".checkout-steps span")]; // Indicadores das etapas do checkout.
const paymentInputs = [...document.querySelectorAll('input[name="payment"]')]; // Opções de forma de pagamento.
const installmentsField = document.querySelector(".credit-installments"); // Área com opções de parcelas.
const installmentsSelect = document.querySelector('select[name="installments"]'); // Seletor de quantidade de parcelas.
const feedback = document.querySelector(".checkout-feedback"); // Mensagem de erro ou estado do pedido.
const cpfInput = form.elements.cpf; // Campo usado para formatar e validar o CPF.
const phoneInput = form.elements.phone; // Campo usado para validar o telefone.
const cepInput = form.elements.cep; // Campo usado para validar o CEP.
const stateInput = form.elements.state; // Campo da UF, limitada a duas letras.

// Nomes de pagamento apresentados na confirmação do pedido.
const paymentLabels = {
    pix: "Pix", // Nome mostrado para pagamento via Pix.
    credit: "Cartão de crédito" // Nome mostrado para pagamento com cartão.
};
let appliedCouponCode = ""; // Cupom ativo; vazio indica que nenhum cupom foi aplicado.

// Lê a sacola salva e descarta produtos com dados inválidos.
function getCart() {
    // Lê o conteúdo salvo; quando não existe, usa uma lista vazia.
    const savedCart = JSON.parse(localStorage.getItem(cartStorageKey) || "[]");
    // Interrompe o checkout se os dados não forem uma lista de produtos.
    if (!Array.isArray(savedCart)) throw new Error("Os dados da sacola estão inválidos. Volte à loja e revise os produtos.");

    // Mantém produtos com nome, preço não negativo e quantidade inteira maior que zero.
    return savedCart.filter((item) =>
        item && typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) && Number(item.price) >= 0 &&
        Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
    );
}

// Recupera os dados do cliente salvos anteriormente.
function getCustomer() {
    // Lê os dados do cliente salvos como texto JSON e converte em objeto.
    const savedCustomer = JSON.parse(localStorage.getItem(customerStorageKey) || "null");
    // Devolve os dados somente se forem um objeto válido; senão, retorna null.
    return savedCustomer && typeof savedCustomer === "object" ? savedCustomer : null;
}

// Converte um valor numérico para o formato de moeda brasileira.
function formatCurrency(value) {
    return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Retorna somente os números de um valor, removendo pontos, hífens e espaços.
function getCpfDigits(value) {
    return String(value || "").replace(/\D/g, "");
}

// Confere o formato e os dígitos verificadores do CPF.
function isValidCpf(value) {
    const cpf = getCpfDigits(value); // Remove a pontuação para validar apenas os números.
    // Rejeita CPFs que não tenham 11 dígitos ou usem o mesmo dígito repetidamente.
    if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;

    const calculateDigit = (length) => {
        let sum = 0;
        // Multiplica cada número pelos pesos usados no cálculo do dígito.
        for (let index = 0; index < length; index++) {
            sum += Number(cpf[index]) * (length + 1 - index);
        }
        const remainder = (sum * 10) % 11; // Calcula o resto usado para obter o dígito verificador.
        return remainder === 10 ? 0 : remainder;
    };

    // Confere se os dois dígitos calculados são iguais aos do CPF informado.
    return calculateDigit(9) === Number(cpf[9]) && calculateDigit(10) === Number(cpf[10]);
}

// Exibe uma mensagem de estado e aplica estilo de erro quando necessário.
function setFeedback(message, isError) {
    feedback.textContent = message;
    feedback.classList.toggle("error", Boolean(isError));
}

// Retorna a forma de pagamento selecionada no formulário.
function paymentSelection() {
    return document.querySelector('input[name="payment"]:checked').value;
}

// Soma o preço de cada produto multiplicado por sua quantidade.
function currentTotal(cart) {
    return cart.reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);
}

// Calcula subtotal, desconto do cupom, frete e total final demonstrativo.
function getOrderTotals(cart) {
    const subtotal = Math.round(currentTotal(cart) * 100) / 100; // Soma os produtos e arredonda para centavos.
    // Calcula 10% de desconto quando há um cupom válido.
    const discount = couponCodes.includes(appliedCouponCode)
        ? Math.round(subtotal * 0.1 * 100) / 100
        : 0;
    const shipping = subtotal >= freeShippingThreshold ? 0 : 19.9; // Frete grátis a partir do limite, ou R$ 19,90.
    return {
        subtotal, // Soma dos produtos antes de desconto e frete.
        discount, // Valor abatido pelo cupom.
        shipping, // Valor do frete.
        total: Math.round((subtotal - discount + shipping) * 100) / 100 // Total final em centavos.
    };
}

// Divide o total em parcelas e distribui os centavos restantes sem perder valor.
function describeInstallments(total, count) {
    const totalCents = Math.round(total * 100); // Converte o total em centavos para dividir sem erro decimal.
    const baseCents = Math.floor(totalCents / count); // Valor mínimo de cada parcela em centavos.
    const extraCents = totalCents % count; // Centavos restantes distribuídos nas primeiras parcelas.
    const amounts = new Map(); // Agrupa parcelas de mesmo valor para exibi-las de forma compacta.

    for (let index = 0; index < count; index++) {
        const amount = (baseCents + (index < extraCents ? 1 : 0)) / 100; // Adiciona um centavo às parcelas que recebem o resto.
        amounts.set(amount, (amounts.get(amount) || 0) + 1);
    }

    return [...amounts.entries()]
        .map(([amount, repetitions]) => `${repetitions > 1 ? `${repetitions}x de ` : ""}${formatCurrency(amount)}`)
        .join(" + ");
}

// Recria as opções de 1 a 12 parcelas mantendo a seleção, se possível.
function updateInstallmentOptions(total) {
    const selectedCount = Number(installmentsSelect.value) || 1; // Guarda a opção atual antes de atualizar a lista.
    installmentsSelect.replaceChildren(); // Remove opções antigas.
    for (let count = 1; count <= 12; count++) {
        const option = document.createElement("option"); // Cria uma opção de parcelamento.
        option.value = String(count); // Guarda a quantidade de parcelas.
        option.textContent = `${count}x — ${describeInstallments(total, count)}`; // Exibe parcelas e seus valores.
        installmentsSelect.append(option);
    }
    installmentsSelect.value = String(Math.min(selectedCount, 12));
}

// Acrescenta uma linha (rótulo e valor) ao detalhamento dos totais.
function appendTotalRow(label, value, className) {
    const row = document.createElement("div"); // Cria o contêiner da linha de total.
    row.className = `checkout-total-row ${className || ""}`.trim(); // Define as classes de estilo da linha.
    const rowLabel = document.createElement("span"); // Cria o texto descritivo da linha.
    rowLabel.textContent = label; // Define o rótulo, como subtotal ou frete.
    const rowValue = document.createElement("strong"); // Cria o elemento que destaca o valor.
    rowValue.textContent = value; // Define o valor que será mostrado.
    row.append(rowLabel, rowValue);
    totalElement.append(row);
}

// Esconde o cadastro e monta o resumo dos dados do cliente e dos produtos.
function renderSummary(customer) {
    const cart = getCart(); // Recupera os produtos que serão mostrados na revisão.
    // Impede a revisão se não houver produtos na sacola.
    if (cart.length === 0) {
        window.location.href = "index.html";
        return false;
    }

    registration.hidden = true; // Esconde a etapa de identificação.
    summary.hidden = false; // Mostra a etapa de revisão.
    success.hidden = true; // Mantém a confirmação final escondida.
    steps.forEach((step, index) => step.classList.toggle("active", index === 1));

    customerElement.replaceChildren();
    const name = document.createElement("strong"); // Cria o campo destacado para o nome do cliente.
    name.textContent = customer.name;
    const details = document.createElement("p"); // Cria o campo de endereço e contato.
    // Junta os componentes do endereço, ignorando os que estiverem vazios.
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

    productsElement.replaceChildren(); // Remove linhas antigas antes de montar a lista atual.
    for (const item of cart) {
        const row = document.createElement("div"); // Contêiner de um produto do pedido.
        row.className = "checkout-product";
        const description = document.createElement("span"); // Mostra quantidade, nome e preço unitário.
        description.textContent = `${item.quantity}× ${item.name} · ${formatCurrency(item.price)} cada`;
        const price = document.createElement("strong"); // Mostra o total deste produto pela quantidade.
        price.textContent = formatCurrency(Number(item.price) * Number(item.quantity));
        row.append(description, price);
        productsElement.append(row);
    }

    couponInput.value = appliedCouponCode;
    couponRemoveButton.hidden = !appliedCouponCode;
    updatePaymentSummary();
    return true;
}

// Atualiza valores, frete, desconto e opções conforme pagamento/cupom atuais.
function updatePaymentSummary() {
    const cart = getCart(); // Recupera a sacola atual.
    const totals = getOrderTotals(cart); // Recalcula subtotal, cupom, frete e total.
    const payment = paymentSelection(); // Lê a forma de pagamento selecionada.
    installmentsField.hidden = payment !== "credit"; // Exibe parcelas apenas para cartão.

    totalElement.replaceChildren(); // Limpa os totais anteriores para não duplicar linhas.
    appendTotalRow("Subtotal dos produtos", formatCurrency(totals.subtotal));
    if (totals.discount > 0) {
        appendTotalRow(`Cupom ${appliedCouponCode} (10%)`, `− ${formatCurrency(totals.discount)}`, "discount-row");
    }
    appendTotalRow("Frete", totals.shipping === 0 ? "Grátis" : formatCurrency(totals.shipping));
    appendTotalRow("Total demonstrativo", formatCurrency(totals.total), "grand-total");

    if (payment === "credit") {
        updateInstallmentOptions(totals.total);
        const installment = document.createElement("span"); // Cria o resumo da quantidade e valor das parcelas.
        installment.className = "installment-summary";
        installment.textContent = `Parcelas estimadas sem juros: ${describeInstallments(totals.total, Number(installmentsSelect.value))}`;
        totalElement.append(installment);
    }
}

// Exibe o resultado da tentativa de aplicação ou remoção do cupom.
function setCouponFeedback(message, isError) {
    couponFeedback.textContent = message;
    couponFeedback.classList.toggle("error", Boolean(isError));
}

// Valida o cupom informado, salva-o e recalcula o resumo.
couponForm.addEventListener("submit", (event) => {
    event.preventDefault(); // Evita que o formulário recarregue a página.
    const code = couponInput.value.trim().toUpperCase(); // Normaliza o código para comparar sem espaços ou caixa diferente.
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

// Remove o cupom salvo e atualiza os valores do pedido.
couponRemoveButton.addEventListener("click", () => {
    try {
        // Apaga o cupom salvo e limpa o estado visível do formulário.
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

// Lê os campos do formulário e monta o objeto com os dados do cliente.
function saveCustomerFromForm() {
    const data = new FormData(form); // Reúne os valores do formulário pelos nomes dos campos.
    return {
        name: data.get("name").trim(), // Nome completo sem espaços extras nas pontas.
        cpf: data.get("cpf").trim(), // CPF informado pelo cliente.
        email: data.get("email").trim(), // E-mail para contato.
        phone: data.get("phone").trim(), // Telefone para contato.
        cep: data.get("cep").trim(), // CEP do endereço.
        address: data.get("address").trim(), // Rua ou avenida.
        number: data.get("number").trim(), // Número do imóvel.
        complement: data.get("complement").trim(), // Complemento opcional.
        neighborhood: data.get("neighborhood").trim(), // Bairro.
        city: data.get("city").trim(), // Cidade.
        state: data.get("state").trim().toUpperCase() // UF em letras maiúsculas.
    };
}

// Confere se os dados salvos do cliente atendem aos requisitos do checkout.
function isCompleteCustomer(customer) {
    const phoneDigits = getCpfDigits(customer && customer.phone); // Extrai os números do telefone para validar seu tamanho.
    // Confere se os campos obrigatórios existem e têm formatos válidos.
    return customer && typeof customer.name === "string" && customer.name.trim() &&
        isValidCpf(customer.cpf || "") && customer.email &&
        phoneDigits.length >= 10 && phoneDigits.length <= 11 &&
        getCpfDigits(customer.cep || "").length === 8 &&
        customer.address && customer.number && customer.neighborhood &&
        customer.city && /^[A-Z]{2}$/.test(customer.state || "");
}

// Preenche o formulário com os dados do cliente já salvos.
function fillCustomerForm(customer) {
    // Percorre os campos do formulário para restaurar os dados já salvos.
    for (const field of form.elements) {
        if (field.name && customer[field.name]) {
            field.value = field.name === "state" ? customer[field.name].toUpperCase() : customer[field.name];
        }
    }
}

// Monta na tela a confirmação do pedido registrado.
function renderOrderConfirmation(order) {
    const confirmation = document.querySelector(".checkout-success-order"); // Área da tela final que recebe os detalhes.
    confirmation.replaceChildren(); // Limpa eventual confirmação anterior.

    const orderNumber = document.createElement("strong"); // Elemento destacado com o código do pedido.
    orderNumber.textContent = `Número do pedido: ${order.id}`;
    confirmation.append(orderNumber);

    for (const item of order.items) {
        const row = document.createElement("p"); // Linha com quantidade, nome e valor do produto.
        row.textContent = `${item.quantity}× ${item.name} — ${formatCurrency(Number(item.price) * Number(item.quantity))}`;
        confirmation.append(row);
    }

    const subtotal = document.createElement("p"); // Linha com o subtotal dos produtos.
    subtotal.textContent = `Subtotal: ${formatCurrency(order.subtotal)}`;
    confirmation.append(subtotal);
    if (order.discount > 0) {
        const discount = document.createElement("p"); // Linha com o desconto concedido pelo cupom.
        discount.textContent = `Cupom ${order.couponCode}: − ${formatCurrency(order.discount)}`;
        confirmation.append(discount);
    }

    const shipping = document.createElement("p"); // Linha com o valor do frete.
    shipping.textContent = `Frete: ${order.shipping === 0 ? "Grátis" : formatCurrency(order.shipping)}`;
    confirmation.append(shipping);

    const payment = document.createElement("p"); // Linha com forma de pagamento e parcelas.
    payment.textContent = `Pagamento: ${paymentLabels[order.payment]}${order.payment === "credit" ? ` · ${order.installments}x (${describeInstallments(order.total, order.installments)})` : ""}`;
    const total = document.createElement("strong"); // Elemento destacado com o total final.
    total.textContent = `Total: ${formatCurrency(order.total)}`;
    confirmation.append(payment, total);
}

// Lê o histórico de pedidos e verifica se ele tem o formato esperado.
function readOrders() {
    const orders = JSON.parse(localStorage.getItem(ordersStorageKey) || "[]"); // Lê o histórico ou cria uma lista vazia.
    if (!Array.isArray(orders)) throw new Error("O histórico de pedidos está inválido.");
    return orders;
}

// Valida e salva o cadastro antes de mostrar a etapa de confirmação.
form.addEventListener("submit", (event) => {
    event.preventDefault(); // Impede o recarregamento padrão do formulário.
    setFeedback("", false); // Limpa mensagens de erro anteriores.
    cpfInput.setCustomValidity(isValidCpf(cpfInput.value) ? "" : "Informe um CPF válido.");
    const phoneDigits = getCpfDigits(phoneInput.value); // Usa só os números para conferir o telefone.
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

    const customer = saveCustomerFromForm(); // Monta o objeto com os dados digitados.
    try {
        localStorage.setItem(customerStorageKey, JSON.stringify(customer));
        renderSummary(customer);
    } catch (error) {
        setFeedback(`Não foi possível salvar seus dados neste navegador: ${error.message}`, true);
    }
});

// Ativa o preenchimento automático do endereço a partir do CEP.
window.bindCepAutofill(form);

// Valida a sacola e o cliente, registra o pedido e limpa a sacola.
confirmButton.addEventListener("click", () => {
    setFeedback("", false); // Limpa mensagens de erro anteriores.
    // Variáveis que receberão os dados carregados antes de registrar o pedido.
    let cart;
    let customer;
    let orders;

    try {
        cart = getCart(); // Carrega e valida os produtos atuais.
        customer = getCustomer(); // Recupera os dados salvos do cliente.
        orders = readOrders(); // Recupera o histórico para incluir o novo pedido.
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

    const payment = paymentSelection(); // Guarda a forma de pagamento escolhida.
    const totals = getOrderTotals(cart); // Calcula os valores finais do pedido.
    const order = {
        id: `CIM-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, // Código identificador do pedido.
        date: new Date().toISOString(), // Data e hora do registro.
        customerEmail: customer.email.toLocaleLowerCase("pt-BR"), // E-mail do cliente em letras minúsculas.
        customerName: customer.name, // Nome do cliente.
        items: cart, // Produtos e quantidades que fazem parte do pedido.
        subtotal: totals.subtotal, // Soma dos produtos antes de desconto e frete.
        discount: totals.discount, // Valor descontado pelo cupom.
        shipping: totals.shipping, // Valor calculado para o frete.
        couponCode: appliedCouponCode, // Código do cupom usado, se houver.
        total: totals.total, // Valor final demonstrativo.
        payment, // Forma de pagamento selecionada.
        installments: payment === "credit" ? Number(installmentsSelect.value) : 1, // Parcelas do cartão; para Pix, fica 1.
        status: "Registrado neste navegador — pagamento não processado" // Informa que não houve cobrança real.
    };

    try {
        localStorage.setItem(ordersStorageKey, JSON.stringify([order, ...orders])); // Salva o novo pedido no início do histórico.
        localStorage.removeItem(cartStorageKey); // Esvazia a sacola após o registro.
    } catch (error) {
        setFeedback(`Não foi possível salvar o pedido neste navegador: ${error.message}`, true);
        return;
    }

    renderOrderConfirmation(order); // Exibe o código e os detalhes do pedido.
    summary.hidden = true; // Oculta a etapa de revisão.
    success.hidden = false; // Mostra a confirmação de registro.
    steps.forEach((step) => step.classList.add("active"));
});

// Formata o CPF enquanto é digitado e limita a entrada a 11 números.
cpfInput.addEventListener("input", () => {
    cpfInput.setCustomValidity(""); // Remove erro antigo enquanto o usuário corrige o CPF.
    const digits = getCpfDigits(cpfInput.value).slice(0, 11); // Mantém apenas os primeiros 11 números.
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

// Limpa a mensagem de validação do telefone quando o usuário corrige o campo.
phoneInput.addEventListener("input", () => {
    phoneInput.setCustomValidity("");
});

// Limpa a mensagem de validação do CEP quando o usuário altera o campo.
cepInput.addEventListener("input", () => {
    cepInput.setCustomValidity("");
});

// Mantém a UF em maiúsculas e limitada a duas letras.
stateInput.addEventListener("input", () => {
    stateInput.value = stateInput.value.toUpperCase().slice(0, 2); // Converte para maiúsculas e limita a 2 letras.
    stateInput.setCustomValidity("");
});

// Recalcula o resumo quando muda o pagamento ou o número de parcelas.
for (const input of paymentInputs) {
    input.addEventListener("change", updatePaymentSummary);
}
installmentsSelect.addEventListener("change", updatePaymentSummary);

// Restaura cupom e cliente salvos; volta à loja se a sacola estiver vazia.
try {
    const savedCoupon = localStorage.getItem(couponStorageKey); // Recupera o cupom usado antes.
    appliedCouponCode = couponCodes.includes(savedCoupon) ? savedCoupon : ""; // Restaura apenas cupons reconhecidos.
    const customer = getCustomer(); // Recupera os dados do cliente previamente salvos.
    if (customer) {
        fillCustomerForm(customer);
        if (isCompleteCustomer(customer)) renderSummary(customer);
    }

    if (getCart().length === 0) { // Sem produtos, não há checkout para continuar.
        window.location.href = "index.html";
    }
} catch (error) {
    setFeedback(`Não foi possível carregar os dados do pedido: ${error.message}`, true);
}
