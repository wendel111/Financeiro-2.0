import {
    saveCard,
        getCards
} from "./cards.js";

import {
    showToast
} from "./utils/toast.js";

import {
    showConfirmModal,
    showInputModal
} from "./utils/modal.js";

    import {
        addTransaction,
        updateTransaction
    } from "./transactions.js";

    import {
        renderApp,
        setEditTransaction,
        setEditFinancialGoal,
        setContributionFinancialGoal,
        setFilter,
        setMonthFilter,
        setSearchFilter,
        setSort,
        setInvoiceCardFilter,
        setInvoiceMonthFilter
    } from "./ui.js";

    import {
        saveGoal,
        saveFinancialGoal,
        updateFinancialGoal,
        addFinancialGoalContribution
    } from "./goals.js";

    import {
        initializeTheme,
        toggleTheme
    } from "./theme.js";

    import {
        exportData,
        importData
    } from "./backup.js";

    let editingId = null;
    let editingFinancialGoalId = null;

    const categories = {
        receita: [
            "Salário",
            "Freelance",
            "Investimentos",
            "Outros"
        ],

        despesa: [
            "Alimentação",
            "Transporte",
            "Saúde",
            "Lazer",
            "Compras",
            "Educação",
            "Contas",
            "Outros"
        ]
    };

    const form = document.getElementById("transaction-form");
    const typeSelect = document.getElementById("type");
    const categorySelect = document.getElementById("category");
    const submitButton = document.getElementById("submit-button");
    const cancelButton = document.getElementById("cancel-button");

    const monthFilter = document.getElementById("month-filter");
    const searchInput = document.getElementById("search-input");
    const sortSelect = document.getElementById("sort-select");
    const filterButtons = document.querySelectorAll(".filter-btn");

    const goalForm = document.getElementById("goal-form");
    const financialGoalForm = document.getElementById("financial-goal-form");

    const exportButton = document.getElementById("export-button");
    const importButton = document.getElementById("import-button");
    const importFile = document.getElementById("import-file");
    const clearDataButton = document.getElementById("clear-data-button");

    const isInstallmentInput = document.getElementById("is-installment");
    const installmentCountInput = document.getElementById("installment-count");

    const themeButton = document.getElementById("theme-toggle");
    const cardForm = document.getElementById("card-form");
    const paymentMethodSelect = document.getElementById("payment-method");
    const creditCardSelect = document.getElementById("credit-card-select");
    const invoiceCardFilter = document.getElementById("invoice-card-filter");
    const invoiceMonthFilter =
    document.getElementById("invoice-month-filter");



    if (invoiceMonthFilter) {
    invoiceMonthFilter.addEventListener(
        "change",
        event => {
            setInvoiceMonthFilter(event.target.value);
        }
    );  
}

    cardForm.addEventListener(
    "submit",
    handleCardSubmit
);

paymentMethodSelect.addEventListener(
    "change",
    () => {
        handlePaymentMethodChange();
        updateTransactionFormVisibility();
    }
);

    typeSelect.addEventListener("change", () => {
    updateCategories();
    updateTransactionFormVisibility();
});
    form.addEventListener("submit", handleSubmit);
    cancelButton.addEventListener("click", cancelEditing);

    goalForm.addEventListener("submit", handleGoalSubmit);
    financialGoalForm.addEventListener("submit", handleFinancialGoalSubmit);

    monthFilter.addEventListener("change", event => {
        setMonthFilter(event.target.value);
    });

    searchInput.addEventListener("input", event => {
        setSearchFilter(event.target.value);
    });

    sortSelect.addEventListener("change", event => {
        setSort(event.target.value);
    });

    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            filterButtons.forEach(btn =>
                btn.classList.remove("active")
            );

            button.classList.add("active");

            setFilter(button.dataset.filter);
        });
    });

    isInstallmentInput.addEventListener("change", () => {
        installmentCountInput.style.display =
            isInstallmentInput.checked
                ? "block"
                : "none";

        if (!isInstallmentInput.checked) {
            installmentCountInput.value = "";
        }
    });

    exportButton.addEventListener("click", exportData);

    importButton.addEventListener("click", () => {
        importFile.click();
    });

    importFile.addEventListener("change", event => {
        const file = event.target.files[0];

        if (!file) {
            return;
        }

        importData(file, () => {
            location.reload();
        });
    });

clearDataButton.addEventListener(
    "click",
    async () => {

        const confirmClear =
            await showConfirmModal({
                title: "Limpar dados",
                message: "Deseja apagar todas as transações e metas?",
                confirmText: "Apagar",
                cancelText: "Cancelar",
                type: "danger"
            });

        if (!confirmClear) {
            return;
        }

        localStorage.removeItem(
            "fincontrol_transactions"
        );

        localStorage.removeItem(
            "fincontrol_goals"
        );

        localStorage.removeItem(
            "fincontrol_financial_goals"
        );

        location.reload();
    }
);

    themeButton.addEventListener("click", toggleTheme);

    setEditTransaction(startEditing);
    setEditFinancialGoal(startEditingFinancialGoal);
    setContributionFinancialGoal(addContributionToFinancialGoal);
    setupNavigation();
    updateCategories();
    updateTransactionFormVisibility();
    renderApp();
    initializeTheme();

    function handleSubmit(event) {
        event.preventDefault();

        const type = typeSelect.value;
        const category = categorySelect.value;
        const description = document.getElementById("description").value;
        const amount = Number(document.getElementById("amount").value);
        const date = document.getElementById("date").value;
        const paymentMethod =
    type === "despesa"
        ? paymentMethodSelect.value
        : null;

const creditCardId =
    paymentMethod === "credito"
        ? Number(creditCardSelect.value)
        : null;

const isPaid =
    type === "receita"
        ? true
        : paymentMethod !== "credito";

        const isInstallment = isInstallmentInput.checked;
        const installmentCount = Number(installmentCountInput.value);
        

        if (editingId) {
            updateTransaction({
                id: editingId,
                type,
                category,
                description,
                amount,
                date,
                installment: false,
                installmentNumber: null,
                installmentTotal: null,
                installmentGroupId: null,
                paymentMethod,
                creditCardId,
                paid: isPaid
            });

            editingId = null;
            submitButton.textContent = "Adicionar";
            cancelButton.style.display = "none";
        } else {
            if (isInstallment) {
                createInstallments({
                    type,
                    category,
                    description,
                    amount,
                    date,
                    installmentCount,
                    paymentMethod,
                    creditCardId
                });
            } else {
                addTransaction({
                    id: Date.now(),
                    type,
                    category,
                    description,
                    amount,
                    date,
                    installment: false,
                    installmentNumber: null,
                    installmentTotal: null,
                    installmentGroupId: null,
                    paymentMethod,
                    creditCardId,
                    paid: isPaid
                });
            }
        }

        renderApp();
        form.reset();
        updateTransactionFormVisibility();
        updateCategories();
        updateTransactionFormVisibility();

        installmentCountInput.style.display = "none";
    }

    function createInstallments({
        type,
        category,
        description,
        amount,
        date,
        installmentCount,
        paymentMethod,
        creditCardId    
    }) {
        if (!installmentCount || installmentCount < 2) {
            showToast("Informe uma quantidade válida de parcelas.");
            return;
        }

        const installmentAmount = amount / installmentCount;
        const baseDate = new Date(date);
        const installmentGroupId = Date.now();

        for (let i = 1; i <= installmentCount; i++) {
            const installmentDate = new Date(baseDate);

            installmentDate.setMonth(
                baseDate.getMonth() + (i - 1)
            );

            addTransaction({
                id: Date.now() + i,
                type,
                category,
                description,
                amount: Number(installmentAmount.toFixed(2)),
                date: formatDateForInput(installmentDate),
                paymentMethod,
                creditCardId,
                installment: true,
                installmentNumber: i,
                installmentTotal: installmentCount,
                installmentGroupId,
                paid: type === "receita"
            });
        }
    }

    function startEditing(transaction) {
        editingId = transaction.id;

        typeSelect.value = transaction.type;

        updateCategories();

        categorySelect.value = transaction.category;

        document.getElementById("description").value =
            transaction.description;

        document.getElementById("amount").value =
            transaction.amount;

        document.getElementById("date").value =
            transaction.date;

        submitButton.textContent = "Salvar";
        cancelButton.style.display = "inline-block";

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    }

    function cancelEditing() {
        editingId = null;

        form.reset();
        updateCategories();

        submitButton.textContent = "Adicionar";
        cancelButton.style.display = "none";
        creditCardSelect.style.display = "none";
        creditCardSelect.required = false;
    }

    function updateCategories() {
        const type = typeSelect.value;

        categorySelect.innerHTML = `
            <option value="">
                Selecione uma categoria
            </option>
        `;

        if (!type || !categories[type]) {
            return;
        }

        categories[type].forEach(category => {
            const option = document.createElement("option");

            option.value = category;
            option.textContent = category;

            categorySelect.appendChild(option);
        });
    }


    function handleGoalSubmit(event) {
        event.preventDefault();

        const category =
            document.getElementById("goal-category").value;

        const amount =
            Number(document.getElementById("goal-amount").value);

        saveGoal({
            category,
            amount
        });

        renderApp();
        goalForm.reset();
    }




        function handleFinancialGoalSubmit(event) {
            event.preventDefault();

            const goal = {
                id: editingFinancialGoalId || Date.now(),
                name: document.getElementById("financial-goal-name").value,
                targetAmount: Number(
                    document.getElementById("financial-goal-target").value
                ),
                currentAmount: Number(
                    document.getElementById("financial-goal-current").value
                ),
                deadline: document.getElementById("financial-goal-deadline").value
            };

            if (editingFinancialGoalId) {
                updateFinancialGoal(goal);
                editingFinancialGoalId = null;
            } else {
            saveFinancialGoal(goal);
        }

        financialGoalForm.reset();
        renderApp();
    }


    function setupNavigation() {
        const navButtons = document.querySelectorAll(".nav-btn");
        const appSections = document.querySelectorAll(".app-section");

        navButtons.forEach(button => {
            button.addEventListener("click", () => {
                navButtons.forEach(btn =>
                    btn.classList.remove("active")
                );

                appSections.forEach(section =>
                    section.classList.remove("active-section")
                );

                button.classList.add("active");

                const sectionId = button.dataset.section;

                document
                    .getElementById(sectionId)
                    .classList.add("active-section");   

                renderApp();
            });
        });
    }

    function formatDateForInput(date) {
        const year = date.getFullYear();

        const month = String(
            date.getMonth() + 1
        ).padStart(2, "0");

        const day = String(
            date.getDate()
        ).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function startEditingFinancialGoal(goal) {
        editingFinancialGoalId = goal.id;

        document.getElementById("financial-goal-name").value =
            goal.name;

        document.getElementById("financial-goal-target").value =
            goal.targetAmount;

        document.getElementById("financial-goal-current").value =
            goal.currentAmount;

        document.getElementById("financial-goal-deadline").value =
            goal.deadline;

        document
            .getElementById("goals-section")
            .scrollIntoView({
                behavior: "smooth"
            });
    }

    async function addContributionToFinancialGoal(goal) {
        const value =
            await showInputModal({
                title: "Adicionar aporte",
                message: `Objetivo: ${goal.name}`,
                inputLabel: "Valor do aporte",
                inputType: "number",
                placeholder: "Ex. 150.00",
                confirmText: "Adicionar",
                cancelText: "Cancelar"
            });

        if (!value) {
            return;
        }

        const amount = Number(value);

        if (!amount || amount <= 0) {
            showToast("Informe um valor válido.", "error");
            return;
        }

        addFinancialGoalContribution(goal.id, amount);

        renderApp();

        showToast("Aporte adicionado com sucesso.", "success");
    }

    function handleCardSubmit(event) {
    event.preventDefault();

    const card = {
        id: Date.now(),
        name: document.getElementById("card-name").value,
        limit: Number(
            document.getElementById("card-limit").value
        ),
        closingDay: Number(
            document.getElementById("card-closing-day").value
        ),
        dueDay: Number(
            document.getElementById("card-due-day").value
        )
    };

    saveCard(card);

    renderApp();

    cardForm.reset();

    showToast(
        "Cartão cadastrado com sucesso.",
        "success"
    );
}
function handlePaymentMethodChange() {
    const paymentMethod =
        paymentMethodSelect.value;

    if (paymentMethod === "credito") {
        creditCardSelect.style.display = "block";
        creditCardSelect.required = true;
        loadCreditCardsSelect();
    } else {
        creditCardSelect.style.display = "none";
        creditCardSelect.required = false;
        creditCardSelect.value = "";
    }
}

function loadCreditCardsSelect() {
    const cards = getCards();

    creditCardSelect.innerHTML = `
        <option value="">
            Selecione o cartão
        </option>
    `;

    cards.forEach(card => {
        const option =
            document.createElement("option");

        option.value = card.id;
        option.textContent = card.name;

        creditCardSelect.appendChild(option);
    });
}

function updateTransactionFormVisibility() {
    const type = typeSelect.value;
    const paymentMethod = paymentMethodSelect.value;

    const isExpense = type === "despesa";
    const isCredit = paymentMethod === "credito";

    paymentMethodSelect.style.display =
        isExpense ? "block" : "none";

    paymentMethodSelect.required = isExpense;

    creditCardSelect.style.display =
        isExpense && isCredit ? "block" : "none";

    creditCardSelect.required =
        isExpense && isCredit;

    isInstallmentInput.parentElement.style.display =
        isExpense && isCredit ? "block" : "none";

    installmentCountInput.style.display =
        isExpense &&
        isCredit &&
        isInstallmentInput.checked
            ? "block"
            : "none";

    if (!isExpense) {
        paymentMethodSelect.value = "";
        creditCardSelect.value = "";
        isInstallmentInput.checked = false;
        installmentCountInput.value = "";
    }
}