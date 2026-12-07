(function () {
    function bindCepAutofill(form) {
        const cepInput = form.querySelector('input[name="cep"]');
        const feedback = form.querySelector(".cep-feedback");
        let timer;
        let requestController;
        let requestNumber = 0;

        cepInput.addEventListener("input", () => {
            const digits = cepInput.value.replace(/\D/g, "").slice(0, 8);
            cepInput.value = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
            const currentRequest = ++requestNumber;
            clearTimeout(timer);
            if (requestController) requestController.abort();
            feedback.textContent = "";
            feedback.className = "cep-feedback";

            if (digits.length !== 8) return;

            feedback.textContent = "Consultando CEP...";
            feedback.classList.add("loading");
            timer = setTimeout(async () => {
                requestController = new AbortController();
                try {
                    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
                        signal: requestController.signal
                    });
                    if (!response.ok) throw new Error("Não foi possível consultar o CEP. Verifique sua conexão.");

                    const result = await response.json();
                    if (result.erro) throw new Error("CEP não encontrado. Confira os números digitados.");
                    if (currentRequest !== requestNumber) return;

                    const addressInput = form.querySelector('input[name="address"]');
                    const neighborhoodInput = form.querySelector('input[name="neighborhood"]');
                    const cityInput = form.querySelector('input[name="city"]');
                    const stateInput = form.querySelector('input[name="state"]');
                    const hasSeparateAddressFields = neighborhoodInput || cityInput || stateInput;

                    if (addressInput && result.logradouro) {
                        addressInput.value = result.logradouro;
                    } else if (addressInput && !hasSeparateAddressFields) {
                        addressInput.value = [result.logradouro, result.bairro, result.localidade && result.uf
                            ? `${result.localidade} - ${result.uf}`
                            : result.localidade || result.uf].filter(Boolean).join(", ");
                    }
                    if (neighborhoodInput) neighborhoodInput.value = result.bairro || "";
                    if (cityInput) cityInput.value = result.localidade || "";
                    if (stateInput) stateInput.value = (result.uf || "").toUpperCase();

                    feedback.textContent = "CEP localizado. Confira os dados e complete o que faltar.";
                    feedback.classList.add("success");
                } catch (error) {
                    if (error.name === "AbortError" || currentRequest !== requestNumber) return;
                    feedback.textContent = error instanceof TypeError || error.name === "SyntaxError"
                        ? "Não foi possível consultar o CEP. Verifique sua conexão ou preencha o endereço manualmente."
                        : error.message || "Falha na consulta. Preencha o endereço manualmente.";
                    feedback.classList.add("error");
                }
            }, 250);
        });
    }

    window.bindCepAutofill = bindCepAutofill;
}());
