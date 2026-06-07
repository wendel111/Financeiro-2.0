export function showConfirmModal({
    title,
    message,
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    type = "danger"
}) {
    return new Promise(resolve => {
        const modal = createModal();

        modal.innerHTML = `
            <div class="modal-backdrop"></div>

            <div class="modal-card">
                <h2>${title}</h2>

                <p>${message}</p>

                <div class="modal-actions">
                    <button class="modal-cancel">
                        ${cancelText}
                    </button>

                    <button class="modal-confirm modal-${type}">
                        ${confirmText}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const close = result => {
            modal.remove();
            resolve(result);
        };

        modal.querySelector(".modal-cancel")
            .addEventListener("click", () => close(false));

        modal.querySelector(".modal-backdrop")
            .addEventListener("click", () => close(false));

        modal.querySelector(".modal-confirm")
            .addEventListener("click", () => close(true));
    });
}

export function showInputModal({
    title,
    message,
    inputLabel = "Valor",
    inputType = "number",
    placeholder = "",
    confirmText = "Salvar",
    cancelText = "Cancelar"
}) {
    return new Promise(resolve => {
        const modal = createModal();

        modal.innerHTML = `
            <div class="modal-backdrop"></div>

            <div class="modal-card">
                <h2>${title}</h2>

                <p>${message}</p>

                <label class="modal-label">
                    ${inputLabel}
                </label>

                <input
                    class="modal-input"
                    type="${inputType}"
                    placeholder="${placeholder}"
                    step="0.01"
                    autofocus
                >

                <div class="modal-actions">
                    <button class="modal-cancel">
                        ${cancelText}
                    </button>

                    <button class="modal-confirm modal-primary">
                        ${confirmText}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const input = modal.querySelector(".modal-input");

        const close = result => {
            modal.remove();
            resolve(result);
        };

        modal.querySelector(".modal-cancel")
            .addEventListener("click", () => close(null));

        modal.querySelector(".modal-backdrop")
            .addEventListener("click", () => close(null));

        modal.querySelector(".modal-confirm")
            .addEventListener("click", () => {
                close(input.value);
            });

        input.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                close(input.value);
            }
        });

        setTimeout(() => input.focus(), 50);
    });
}

function createModal() {
    const modal = document.createElement("div");
    modal.className = "modal-root";

    return modal;
}