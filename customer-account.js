(function () {
    const customerAccount = document.querySelector(".customer-account");
    const customerGreeting = document.querySelector(".customer-greeting");
    const customerOrders = document.querySelector(".customer-orders");
    const overlay = document.querySelector(".account-overlay");
    const modal = document.querySelector(".account-modal");
    const closeButton = document.querySelector(".account-close");
    const form = document.querySelector(".account-form");
    const phoneInput = form.elements.phone;
    const feedback = document.querySelector(".account-form .account-feedback");
    const successMessage = document.querySelector(".account-registration-success");
    const customerStorageKey = "loja-cimol-customer";
    let returnFocus = null;

    function setFeedback(message, isError) {
        feedback.textContent = message;
        feedback.classList.toggle("error", Boolean(isError));
        feedback.hidden = !message;
    }

    function focusNameWhenVisible() {
        if (!modal.classList.contains("open")) return;
        if (getComputedStyle(modal).visibility === "visible") {
            form.elements.name.focus();
            return;
        }
        requestAnimationFrame(focusNameWhenVisible);
    }

    function updateAccountLink(customer) {
        const hasCustomer = customer && typeof customer.name === "string" &&
            customer.name.trim() && typeof customer.email === "string" && customer.email.trim();
        customerGreeting.textContent = hasCustomer
            ? `Olá, ${customer.name.trim().split(/\s+/)[0]}`
            : "Cadastre-se";
        customerOrders.textContent = hasCustomer ? "Minha conta" : "Antes da compra";
        customerAccount.dataset.registered = String(Boolean(hasCustomer));
    }

    function getSavedCustomer() {
        const savedCustomer = localStorage.getItem(customerStorageKey);
        return savedCustomer === null ? null : JSON.parse(savedCustomer);
    }

    function openModal() {
        returnFocus = document.activeElement;
        form.reset();
        form.hidden = false;
        successMessage.hidden = true;
        setFeedback("", false);
        overlay.hidden = false;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("account-open");
        requestAnimationFrame(focusNameWhenVisible);
    }

    function closeModal() {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
        overlay.hidden = true;
        document.body.classList.remove("account-open");
        if (returnFocus && returnFocus.isConnected) returnFocus.focus();
    }

    customerAccount.addEventListener("click", (event) => {
        let customer;
        try {
            customer = getSavedCustomer();
        } catch (error) {
            event.preventDefault();
            openModal();
            setFeedback(`Não foi possível ler o cadastro salvo: ${error.message}`, true);
            return;
        }

        if (customer && customerAccount.dataset.registered === "true") return;
        event.preventDefault();
        openModal();
    });

    closeButton.addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    document.addEventListener("keydown", (event) => {
        if (!modal.classList.contains("open")) return;
        if (event.key === "Escape") {
            closeModal();
            return;
        }
        if (event.key !== "Tab") return;

        const focusableElements = [...modal.querySelectorAll("input:not(:disabled), button:not(:disabled), a[href]")]
            .filter((element) => element.getClientRects().length > 0);
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    });

    phoneInput.addEventListener("input", () => phoneInput.setCustomValidity(""));
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const phoneDigits = phoneInput.value.replace(/\D/g, "");
        phoneInput.setCustomValidity(phoneDigits.length >= 10 && phoneDigits.length <= 11
            ? ""
            : "Informe um telefone com DDD.");
        if (!form.reportValidity()) return;

        const customer = {
            name: form.elements.name.value.trim(),
            email: form.elements.email.value.trim().toLocaleLowerCase("pt-BR"),
            phone: phoneInput.value.trim()
        };

        try {
            localStorage.setItem(customerStorageKey, JSON.stringify(customer));
        } catch (error) {
            setFeedback(`Não foi possível salvar o cadastro neste navegador: ${error.message}`, true);
            return;
        }

        updateAccountLink(customer);
        form.hidden = true;
        successMessage.hidden = false;
    });

    try {
        updateAccountLink(getSavedCustomer());
    } catch (error) {
        updateAccountLink(null);
    }
}());
